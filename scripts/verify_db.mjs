import pg from "pg";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");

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

async function main() {
  const pool = new pg.Pool({ connectionString });

  try {
    const { rows: countRows } = await pool.query(
      "SELECT count(*)::int AS cnt FROM public.slum_clusters",
    );
    console.log(`1. Total records: ${countRows[0].cnt}`);

    const { rows: dupCids } = await pool.query(`
      SELECT cluster_id, count(*) as cnt 
      FROM public.slum_clusters 
      GROUP BY cluster_id 
      HAVING count(*) > 1
    `);
    console.log(`2. Duplicate cluster_ids: ${dupCids.length}`);

    const { rows: validCoords } = await pool.query(
      "SELECT count(*)::int AS cnt FROM public.slum_clusters WHERE latitude IS NOT NULL AND longitude IS NOT NULL",
    );
    const { rows: missingCoords } = await pool.query(
      "SELECT count(*)::int AS cnt FROM public.slum_clusters WHERE latitude IS NULL OR longitude IS NULL",
    );

    const { rows: dupCoords } = await pool.query(`
      SELECT latitude, longitude, count(*) as cnt 
      FROM public.slum_clusters 
      WHERE latitude IS NOT NULL AND longitude IS NOT NULL
      GROUP BY latitude, longitude 
      HAVING count(*) > 1
    `);

    let totalAffectedByDups = 0;
    dupCoords.forEach((d) => (totalAffectedByDups += parseInt(d.cnt)));

    console.log(`3. Valid coords: ${validCoords[0].cnt}`);
    console.log(`3. Missing coords: ${missingCoords[0].cnt}`);
    console.log(
      `3. Duplicate coord pairs: ${dupCoords.length} (affecting ${totalAffectedByDups} records)`,
    );
  } finally {
    await pool.end();
  }
}

main().catch(console.error);
