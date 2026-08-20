import pg from "pg";
import { readFileSync } from "fs";

const env = Object.fromEntries(
  readFileSync(".env", "utf8")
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

const pwdMatch = env.DATABASE_URL?.match(/:([^@:]+)@/);
const pwd = pwdMatch ? pwdMatch[1] : "";
const projectRef = env.NEXT_PUBLIC_SUPABASE_URL?.match(/https:\/\/([^.]+)/)?.[1];

console.log("Project Ref:", projectRef);

async function testHost(host, port) {
  const user = host.includes("pooler") ? `postgres.${projectRef}` : "postgres";
  const connectionString = `postgresql://${user}:${encodeURIComponent(pwd)}@${host}:${port}/postgres`;
  console.log(`Connecting to ${host}:${port}...`);
  const pool = new pg.Pool({ connectionString, connectionTimeoutMillis: 5000 });
  try {
    const res = await pool.query("SELECT current_database(), current_user;");
    console.log(`SUCCESS on ${host}:${port}:`, res.rows[0]);
    await pool.end();
    return true;
  } catch (err) {
    console.log(`FAILED on ${host}:${port}:`, err.message);
    await pool.end();
    return false;
  }
}

async function run() {
  await testHost("aws-0-ap-south-1.pooler.supabase.com", 6543);
  await testHost("aws-0-ap-south-1.pooler.supabase.com", 5432);
}

run();
