#!/usr/bin/env node
// Generates lib/database.types.ts from the live Supabase schema.
//
// This is a deterministic stand-in for `supabase gen types` (which requires the
// Docker daemon). It introspects the public schema over a direct postgres
// connection (DATABASE_URL or the Supabase pooler) and emits the exact
// Database type shape that @supabase/supabase-js expects.
//
// Usage: node scripts/gen-types.mjs [--db-url <connection string>]
import pg from "pg";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");

function loadEnv() {
  try {
    const raw = readFileSync(resolve(root, ".env"), "utf8");
    const env = {};
    for (const line of raw.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
      if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
    return env;
  } catch {
    return {};
  }
}

const env = loadEnv();
const dbUrlArg = process.argv.find((a) => a.startsWith("--db-url="));
const dbUrl =
  (dbUrlArg && dbUrlArg.slice("--db-url=".length)) ||
  env.DATABASE_URL ||
  env.SUPABASE_DB_URL;

if (!dbUrl) {
  console.error("No DATABASE_URL found. Set DATABASE_URL in .env or pass --db-url=...");
  process.exit(1);
}

const projectRef = env.NEXT_PUBLIC_SUPABASE_URL?.match(/https:\/\/([^.]+)/)?.[1] || "";
let connectionString = dbUrl;
if (dbUrl.includes(".supabase.co")) {
  const pwd = dbUrl.match(/:([^@:]+)@/)?.[1] || "";
  connectionString = `postgresql://postgres.${projectRef}:${encodeURIComponent(pwd)}@aws-0-ap-south-1.pooler.supabase.com:5432/postgres`;
} else if (
  dbUrl.includes(".pooler.supabase.com") &&
  !dbUrl.includes(`postgres.${projectRef}`)
) {
  connectionString = dbUrl.replace(/\/\/postgres:/, `//postgres.${projectRef}:`);
}

const pool = new pg.Pool({ connectionString, max: 2 });

let enums = {};

const PG_TO_TS = {
  uuid: "string",
  text: "string",
  varchar: "string",
  bpchar: "string",
  name: "string",
  timestamptz: "string",
  timestamp: "string",
  date: "string",
  time: "string",
  timetz: "string",
  float8: "number",
  float4: "number",
  int8: "number",
  int4: "number",
  int2: "number",
  numeric: "number",
  bool: "boolean",
  jsonb: "Json",
  json: "Json",
};

function tsType(pgType, enumName) {
  if (enumName) return `Database["public"]["Enums"]["${enumName}"]`;
  return PG_TO_TS[pgType] ?? "unknown";
}

const SCHEMA = "public";

async function main() {
  // Tables and columns
  const tablesRes = await pool.query(
    `select c.relname as table_name
       from pg_class c
       join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = $1 and c.relkind = 'r' and not c.relispartition
      order by c.relname`,
    [SCHEMA],
  );
  const tables = tablesRes.rows.map((r) => r.table_name);

  const colsRes = await pool.query(
    `select
       c.relname as table_name,
       a.attname as column_name,
       t.typname as pg_type,
       format_type(a.atttypid, a.atttypmod) as full_type,
       a.attnotnull as not_null,
       pg_get_expr(ad.adbin, ad.adrelid) as default_expr,
       et.typname as enum_type
     from pg_attribute a
     join pg_class c on c.oid = a.attrelid
     join pg_namespace n on n.oid = c.relnamespace
     join pg_type t on t.oid = a.atttypid
     left join pg_type et on et.oid = a.atttypid and et.typtype = 'e'
     left join pg_attrdef ad on ad.adrelid = a.attrelid and ad.adnum = a.attnum
    where n.nspname = $1 and c.relkind = 'r' and a.attnum > 0 and not a.attisdropped
    order by c.relname, a.attnum`,
    [SCHEMA],
  );
  const columnsByTable = {};
  for (const c of colsRes.rows) {
    (columnsByTable[c.table_name] ??= []).push(c);
  }
  const rowShapeOf = (tableName) => {
    const cols = columnsByTable[tableName];
    if (!cols) return null;
    return cols.map((c) => {
      const nullable = c.not_null ? "" : " | null";
      return `${c.column_name}: ${tsType(c.pg_type, c.enum_type)}${nullable}`;
    });
  };

  // Enums
  const enumRes = await pool.query(
    `select t.typname as enum_name,
            array_agg(e.enumlabel order by e.enumsortorder) as labels
       from pg_type t
       join pg_namespace n on n.oid = t.typnamespace
       join pg_enum e on e.enumtypid = t.oid
      where n.nspname = $1 and t.typtype = 'e'
      group by t.typname
      order by t.typname`,
    [SCHEMA],
  );
  const normalizeLabels = (v) => {
    if (Array.isArray(v)) return v;
    if (typeof v === "string") {
      const m = v.match(/^\{(.*)\}$/);
      return m ? m[1].split(",").filter(Boolean) : [];
    }
    return [];
  };
  enums = Object.fromEntries(
    enumRes.rows.map((r) => [r.enum_name, normalizeLabels(r.labels)]),
  );

  // Foreign keys
  const fkRes = await pool.query(
    `select
       con.conname as fk_name,
       rel.relname as table_name,
       att.attname as column_name,
       rel2.relname as referenced_table,
       att2.attname as referenced_column,
       con.confupdtype as upd_type,
       con.confdeltype as del_type
     from pg_constraint con
     join pg_class rel on rel.oid = con.conrelid
     join pg_namespace n on n.oid = rel.relnamespace
     join pg_class rel2 on rel2.oid = con.confrelid
     join pg_namespace n2 on n2.oid = rel2.relnamespace
     join lateral unnest(con.conkey) with ordinality k(attnum, ord) on true
     join lateral unnest(con.confkey) with ordinality f(attnum, ord) on f.ord = k.ord
     join pg_attribute att on att.attrelid = con.conrelid and att.attnum = k.attnum
     join pg_attribute att2 on att2.attrelid = con.confrelid and att2.attnum = f.attnum
    where con.contype = 'f' and n.nspname = $1 and n2.nspname = $1
    order by con.conname, k.ord`,
    [SCHEMA],
  );
  const fksByTable = {};
  for (const f of fkRes.rows) {
    (fksByTable[f.table_name] ??= []).push(f);
  }

  // Functions (only scalar/table-returning, excluding triggers)
  const fnRes = await pool.query(
    `select p.proname as fn_name,
            pg_get_function_arguments(p.oid) as args,
            pg_get_function_result(p.oid) as result,
            t.typname as return_type_name,
            t.typtype as return_typtype,
            p.proretset as returns_set
       from pg_proc p
       join pg_namespace n on n.oid = p.pronamespace
       join pg_type t on t.oid = p.prorettype
      where n.nspname = $1 and p.prokind = 'f' and p.proname not in
            ('handle_new_user', 'set_updated_at', 'prevent_role_escalation', 'prevent_verification_self_service')
      order by p.proname`,
    [SCHEMA],
  );

  const fmt = (v) => JSON.stringify(v);

  const lines = [];
  lines.push("// Generated by scripts/gen-types.mjs from the live Supabase schema.");
  lines.push(
    "// This is the single source of truth for database types consumed by the app.",
  );
  lines.push("// Do not edit by hand — regenerate after schema changes.");
  lines.push("/* eslint-disable @typescript-eslint/no-empty-object-type */");
  lines.push("");
  lines.push(
    "export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];",
  );
  lines.push("");
  lines.push("export type Database = {");
  lines.push(`  public: {`);

  // Tables
  lines.push(`    Tables: {`);
  for (const table of tables) {
    const cols = columnsByTable[table] ?? [];
    const pks = new Set();
    const pkRes = await pool.query(
      `select a.attname
         from pg_index i
         join pg_attribute a on a.attrelid = i.indrelid and a.attnum = any(i.indkey)
        where i.indrelid = '${SCHEMA}.${table}'::regclass and i.indisprimary`,
    );
    pkRes.rows.forEach((r) => pks.add(r.attname));

    const rowProps = cols.map((c) => {
      const nullable = c.not_null ? "" : " | null";
      return `          ${c.column_name}: ${tsType(c.pg_type, c.enum_type)}${nullable};`;
    });
    const insertProps = cols.map((c) => {
      const required = c.not_null && !c.default_expr;
      const nullable = c.not_null ? "" : " | null";
      return `          ${c.column_name}${required ? "" : "?"}: ${tsType(c.pg_type, c.enum_type)}${nullable};`;
    });
    const updateProps = cols.map((c) => {
      const nullable = c.not_null ? "" : " | null";
      return `          ${c.column_name}?: ${tsType(c.pg_type, c.enum_type)}${nullable};`;
    });

    const fks = fksByTable[table] ?? [];
    const relationships = fks.map((f) => {
      const isOneToOne =
        pks.has(f.column_name) && f.upd_type === "c" && f.del_type === "c";
      return {
        foreignKeyName: f.fk_name,
        columns: [f.column_name],
        isOneToOne,
        referencedRelation: f.referenced_table,
        referencedColumns: [f.referenced_column],
      };
    });

    lines.push(`      ${table}: {`);
    lines.push(`        Row: {`);
    lines.push(...rowProps);
    lines.push(`        }`);
    lines.push(`        Insert: {`);
    lines.push(...insertProps);
    lines.push(`        }`);
    lines.push(`        Update: {`);
    lines.push(...updateProps);
    lines.push(`        }`);
    lines.push(`        Relationships: ${fmt(relationships)}`);
    lines.push(`      }`);
  }
  lines.push(`    }`);

  // Views
  lines.push(`    Views: {}`);

  // Functions
  lines.push(`    Functions: {`);
  for (const fn of fnRes.rows) {
    const args = fn.args
      .split(",")
      .filter(Boolean)
      .map((s) => s.trim());
    const argLines = [];
    for (const a of args) {
      const m = a.match(/^(?:IN\s+)?(\w+)\s+(.*)$/);
      if (!m) continue;
      const [name, rest] = [m[1], m[2]];
      const hasDefault = /DEFAULT/i.test(rest);
      const typeText = rest.replace(/\s+DEFAULT\s+.*$/i, "").replace(/^"|"$/g, "");
      argLines.push(`${name}${hasDefault ? "?" : ""}: ${pgArgType(typeText)}`);
    }
    let returns;
    if (fn.return_typtype === "c" && rowShapeOf(fn.return_type_name)) {
      returns = `{ ${rowShapeOf(fn.return_type_name).join("; ")} }`;
    } else if (fn.returns_set) {
      returns = `Array<${tsType(fn.return_type_name, enums[fn.return_type_name])}>`;
    } else {
      returns = enums[fn.return_type_name]
        ? tsType(fn.return_type_name, enums[fn.return_type_name])
        : tsType(fn.return_type_name);
    }
    lines.push(`      ${fn.fn_name}: {`);
    lines.push(`        Args: { ${argLines.join("; ")} }`);
    lines.push(`        Returns: ${returns}`);
    lines.push(`      }`);
  }
  lines.push(`    }`);

  // Enums
  lines.push(`    Enums: {`);
  for (const [name, labels] of Object.entries(enums)) {
    lines.push(`      ${name}: ${labels.map((l) => fmt(l)).join(" | ")}`);
  }
  lines.push(`    }`);

  lines.push(`    CompositeTypes: {}`);
  lines.push(`  }`);
  lines.push(`};`);
  lines.push("");

  const output = lines.join("\n");
  writeFileSync(resolve(root, "lib/database.types.ts"), output, "utf8");
  console.log(`Generated lib/database.types.ts (${output.length} bytes)`);
  await pool.end();
}

function pgArgType(t) {
  const cleaned = t.replace(/"/g, "");
  if (cleaned in enums) return cleaned;
  if (cleaned === "double precision") return "number";
  const base = cleaned.split(" ")[0];
  return PG_TO_TS[base] ?? "unknown";
}

main().catch((e) => {
  console.error("Failed to generate types:", e.message);
  process.exit(1);
});
