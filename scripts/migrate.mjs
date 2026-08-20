import pg from "pg";
import { readFileSync, readdirSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");

const env = Object.fromEntries(
  readFileSync(resolve(root, ".env"), "utf8")
    .split(/\r?\n/)
    .filter(Boolean)
    .map((l) => {
      const i = l.indexOf("=");
      return [
        l.slice(0, i).trim(),
        l
          .slice(i + 1)
          .trim()
          .replace(/^['"]|['"]$/g, ""),
      ];
    }),
);

const projectRef = env.NEXT_PUBLIC_SUPABASE_URL?.match(/https:\/\/([^.]+)/)?.[1] || "";
const dbUrl = env.DATABASE_URL || "";
const pwd = dbUrl.match(/:([^@:]+)@/)?.[1] || "";
const connectionString = `postgresql://postgres.${projectRef}:${encodeURIComponent(pwd)}@aws-0-ap-south-1.pooler.supabase.com:5432/postgres`;

const pool = new pg.Pool({ connectionString });

async function main() {
  const migrationsDir = resolve(root, "supabase/migrations");
  const files = readdirSync(migrationsDir)
    .filter((f) => f.endsWith(".sql"))
    .sort();

  console.log(`Found ${files.length} migration files in supabase/migrations/`);

  for (const file of files) {
    console.log(`Running migration: ${file}...`);
    const sql = readFileSync(resolve(migrationsDir, file), "utf8");
    try {
      await pool.query(sql);
      console.log(`✓ Migration ${file} applied successfully.`);
    } catch (err) {
      if (
        err.message.includes("already exists") ||
        err.message.includes("duplicate key")
      ) {
        console.log(`ℹ Notice for ${file}: ${err.message} (skipping duplicate creation)`);
      } else {
        console.error(`✗ Error applying ${file}:`, err.message);
        throw err;
      }
    }
  }

  await pool.end();
  console.log("\nAll migrations completed successfully.");
}

main().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
