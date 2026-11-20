#!/usr/bin/env node
/**
 * Master Seeding Orchestrator for ResourceBridge.
 *
 * Runs all seed scripts in sequential order to set up:
 * 1. Platform Admin & Verified NGO ("Hope Relief Network") + NGO Members
 * 2. Nearby Active Donations scoped to Hope Relief Network
 * 3. Historical Beneficiaries, Allocations, and Analytics
 * 4. Mumbai Slum Clusters dataset (if DB pooler connection available)
 *
 * Usage: npm run db:seed  OR  node scripts/seed-all.mjs
 */

import { spawn } from "node:child_process";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));

function runScript(scriptPath, name) {
  return new Promise((res, rej) => {
    console.log(`\n======================================================`);
    console.log(`  [SEED RUNNER] Starting: ${name}`);
    console.log(`======================================================\n`);

    const child = spawn(process.execPath, [scriptPath], {
      stdio: "inherit",
      env: process.env,
    });

    child.on("close", (code) => {
      if (code === 0) {
        console.log(`\n  ✓ [SEED RUNNER] Completed successfully: ${name}`);
        res();
      } else {
        rej(new Error(`Script ${name} failed with exit code ${code}`));
      }
    });

    child.on("error", (err) => {
      rej(err);
    });
  });
}

async function main() {
  console.log("╔═══════════════════════════════════════════════════════╗");
  console.log("║     RESOURCEBRIDGE UNIFIED DATABASE SEED RUNNER       ║");
  console.log("╚═══════════════════════════════════════════════════════╝");

  try {
    // 1. Seed Platform Admin, Verified NGO ("Hope Relief Network"), and Members
    await runScript(
      resolve(__dirname, "seed-admin-and-ngo.mjs"),
      "Step 1: Admin, NGO & Members",
    );

    // 2. Seed Nearby Active Donations
    await runScript(
      resolve(__dirname, "seed_nearby_donations.mjs"),
      "Step 2: Nearby Active Donations",
    );

    // 3. Seed Beneficiaries, Distributions & Historical Analytics
    await runScript(
      resolve(__dirname, "seed_hope_relief_analytics.mjs"),
      "Step 3: Beneficiaries, Distributions & Analytics",
    );

    // 4. Seed Slum Clusters (Geospatial)
    try {
      await runScript(
        resolve(__dirname, "seed-slum-clusters.mjs"),
        "Step 4: Slum Clusters Dataset",
      );
    } catch (slumErr) {
      console.warn(
        `\n  ⚠ [SEED RUNNER] Slum clusters step skipped or failed: ${slumErr.message}`,
      );
      console.warn("  (This requires a direct PostgreSQL connection to pooler.)");
    }

    console.log("\n========================================================");
    console.log("  🎉 ALL DATABASE SEEDING COMPLETED SUCCESSFULLY!        ");
    console.log("========================================================\n");
    console.log("Available Test Accounts:");
    console.log("  • NGO Admin:      ngo@gmail.com        / password123");
    console.log("  • NGO Member:     member@gmail.com     / password123");
    console.log("  • Platform Admin: admin@gmail.com      / password123");
    console.log("  • Volunteer:      volunteer@gmail.com  / password123");
    console.log("========================================================\n");
  } catch (error) {
    console.error("\n❌ [SEED RUNNER ERROR]:", error.message);
    process.exit(1);
  }
}

main();
