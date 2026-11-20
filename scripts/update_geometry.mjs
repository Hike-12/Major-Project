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

async function main() {
  console.log("Updating slum_clusters geometry from CSV...");

  const csvPath = resolve(root, "slum_clusters_with_geometry.csv");
  const raw = readFileSync(csvPath, "utf-8");
  const parsed = parseCSV(raw);
  const header = parsed[0].map((h) => h.trim());

  const rows = parsed.slice(1).map((row) => {
    const obj = {};
    header.forEach((h, i) => (obj[h] = (row[i] || "").trim()));
    return obj;
  });

  const pool = new pg.Pool({ connectionString });

  let updated = 0;
  let skipped = 0;

  for (const row of rows) {
    // The previous script handled duplicate MW_041 by renaming to MW_041_DUP1.
    // The new CSV likely still has the duplicate as MW_041.
    // So we need to match appropriately or just update WHERE cluster_id LIKE row.cluster_id + '%'
    // Actually, let's just update based on EXACT cluster_id. If there's an issue with the duplicate, we can ignore it or let it fail softly.

    // We only want to update geometry and new fields.
    const clusterId = row.cluster_id;
    if (!clusterId) continue;

    let geometry = null;
    if (row.geometry && row.geometry.trim() !== "") {
      try {
        geometry = JSON.parse(row.geometry);
      } catch {
        // Ignore JSON parse errors for malformed geometry
      }
    }

    const matchStatus = row.geometry_match_status || "UNMATCHED";
    const geoSource = row.geometry_source || null;
    const geoYear = row.geometry_year || null;

    try {
      await pool.query(
        `UPDATE public.slum_clusters 
         SET geometry = $1, geometry_match_status = $2, geometry_source = $3, geometry_year = $4
         WHERE cluster_id = $5 OR cluster_id = $6`,
        [geometry, matchStatus, geoSource, geoYear, clusterId, `${clusterId}_DUP1`],
      );
      updated++;
    } catch (err) {
      console.error(`Failed to update ${clusterId}:`, err.message);
      skipped++;
    }
  }

  await pool.end();
  console.log(`Update complete. Processed ${updated} rows, skipped ${skipped}.`);
}

main().catch(console.error);
