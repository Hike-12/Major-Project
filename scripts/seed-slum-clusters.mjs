#!/usr/bin/env node
/**
 * Seed slum_clusters table from the Mumbai slum master CSV dataset.
 *
 * Usage: node scripts/seed-slum-clusters.mjs
 *
 * Reads: mumbai_slum_master_dataset_map_only.csv (project root)
 * Target: public.slum_clusters table in Supabase
 */

import pg from "pg";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");

// ─── Load .env ───────────────────────────────────────────────────────────────
function loadEnv() {
  const raw = readFileSync(resolve(root, ".env"), "utf8");
  const env = {};
  for (const line of raw.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
  return env;
}

const env = loadEnv();
const projectRef = env.NEXT_PUBLIC_SUPABASE_URL?.match(/https:\/\/([^.]+)/)?.[1] || "";
const dbUrl = env.DATABASE_URL || "";
const pwd = dbUrl.match(/:([^@:]+)@/)?.[1] || "";
const connectionString = `postgresql://postgres.${projectRef}:${encodeURIComponent(pwd)}@aws-0-ap-south-1.pooler.supabase.com:5432/postgres`;

// ─── CSV Parser (handles quoted fields with commas) ──────────────────────────
function parseCSV(text) {
  const lines = [];
  let line = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        line.push(field);
        field = "";
      } else if (ch === "\n" || (ch === "\r" && text[i + 1] === "\n")) {
        line.push(field);
        field = "";
        if (line.length > 1 || line[0] !== "") lines.push(line);
        line = [];
        if (ch === "\r") i++;
      } else {
        field += ch;
      }
    }
  }
  if (field || line.length) {
    line.push(field);
    lines.push(line);
  }
  return lines;
}

// ─── Main ────────────────────────────────────────────────────────────────────
async function main() {
  console.log("═══════════════════════════════════════════════════════");
  console.log("  Seeding slum_clusters from CSV");
  console.log("═══════════════════════════════════════════════════════\n");

  const csvPath = resolve(root, "mumbai_slum_master_dataset_map_only.csv");
  const raw = readFileSync(csvPath, "utf-8");
  const parsed = parseCSV(raw);
  const header = parsed[0].map((h) => h.trim());
  const rows = parsed.slice(1).map((row) => {
    const obj = {};
    header.forEach((h, i) => (obj[h] = (row[i] || "").trim()));
    return obj;
  });

  console.log(`[INFO] CSV rows parsed: ${rows.length}`);

  const pool = new pg.Pool({ connectionString });

  // Check if table already has data
  const { rows: existing } = await pool.query(
    "SELECT count(*)::int AS cnt FROM public.slum_clusters",
  );
  if (existing[0].cnt > 0) {
    console.log(
      `[INFO] Table already has ${existing[0].cnt} rows. Clearing before re-seed...`,
    );
    await pool.query("DELETE FROM public.slum_clusters");
  }

  // Handle duplicate cluster_id: MW_041 appears twice.
  // Append a suffix to the second occurrence.
  const seenIds = new Set();
  let dupCount = 0;

  const insertSQL = `
    INSERT INTO public.slum_clusters (
      cluster_id, slum_name, ward, village_division, taluka,
      shape_area_sq_m, shape_area_acres,
      latitude, longitude, coordinate_source,
      estimated_population, estimated_male_pop, estimated_female_pop,
      estimated_sex_ratio, population_method, population_year,
      population_warning, data_status
    ) VALUES (
      $1, $2, $3, $4, $5,
      $6, $7,
      $8, $9, $10,
      $11, $12, $13,
      $14, $15, $16,
      $17, $18
    )
  `;

  let inserted = 0;
  let skipped = 0;

  for (const row of rows) {
    let clusterId = row.cluster_id;
    if (!clusterId) {
      skipped++;
      continue;
    }

    // Handle duplicate cluster IDs
    if (seenIds.has(clusterId)) {
      dupCount++;
      clusterId = `${clusterId}_DUP${dupCount}`;
      console.log(
        `[WARN] Duplicate cluster_id "${row.cluster_id}" renamed to "${clusterId}"`,
      );
    }
    seenIds.add(clusterId);

    const lat = parseFloat(row.latitude);
    const lng = parseFloat(row.longitude);
    if (isNaN(lat) || isNaN(lng)) {
      skipped++;
      continue;
    }

    const params = [
      clusterId,
      row.slum_name || null,
      row.ward,
      row.village_division || null,
      row.taluka || null,
      parseFloat(row.shape_area_sq_m) || null,
      parseFloat(row.shape_area_acres) || null,
      lat,
      lng,
      row.coordinate_source || null,
      parseInt(row.estimated_population, 10) || null,
      parseInt(row.estimated_male_population, 10) || null,
      parseInt(row.estimated_female_population, 10) || null,
      parseFloat(row.estimated_sex_ratio_female_per_1000_male) || null,
      row.population_method || null,
      row.population_year_reference || null,
      row.population_warning || null,
      "ACTIVE",
    ];

    try {
      await pool.query(insertSQL, params);
      inserted++;
    } catch (err) {
      console.error(`[ERROR] Failed to insert ${clusterId}: ${err.message}`);
      skipped++;
    }

    if (inserted % 500 === 0 && inserted > 0) {
      console.log(`  ... inserted ${inserted} / ${rows.length}`);
    }
  }

  // Verify
  const { rows: verify } = await pool.query(
    "SELECT count(*)::int AS cnt FROM public.slum_clusters",
  );

  await pool.end();

  console.log(`\n═══════════════════════════════════════════════════════`);
  console.log(`  SEED COMPLETE`);
  console.log(`  Inserted: ${inserted}`);
  console.log(`  Skipped:  ${skipped}`);
  console.log(`  Dups renamed: ${dupCount}`);
  console.log(`  DB row count: ${verify[0].cnt}`);
  console.log(`═══════════════════════════════════════════════════════\n`);
}

main().catch((err) => {
  console.error("[FATAL]", err);
  process.exit(1);
});
