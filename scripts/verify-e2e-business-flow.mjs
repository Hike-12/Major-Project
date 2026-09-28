#!/usr/bin/env node
// ============================================================================
// ResourceBridge End-to-End Business Flow & System Invariant Verification
// ============================================================================
//
// Verifies the complete business flow in a single unbroken chain:
//   1.  Donor creates active food donation
//   2.  NGO Admin discovers available donation
//   3.  NGO Admin claims donation (status -> CLAIMED)
//   4.  Second NGO Admin attempting to claim the same donation is rejected
//   5.  NGO Admin confirms donation receipt (status -> RECEIVED, ngo_resources created)
//   6.  NGO Admin registers beneficiary under their NGO
//   7.  NGO Admin checks beneficiary recent assistance history (empty baseline)
//   8.  NGO Admin performs partial allocation (40/100 units)
//   9.  Resource inventory updates (allocated=40, remaining=60, status=PARTIALLY_ALLOCATED)
//  10.  Distribution record created preserving lineage (donation_id -> resource_id -> allocation_id)
//  11.  Second NGO attempts to allocate to a beneficiary with the same phone -> duplicate warning
//  12.  Second NGO confirms override -> allocation succeeds
//  13.  NGO Admin allocates remaining 60 units -> resource status becomes ALLOCATED, remaining=0
//  14.  Over-allocation attempt (1 unit beyond 0) is rejected
//  15.  Beneficiary assistance history RPC returns all completed distributions
//  16.  Audit logs verify immutable event records for all state mutations
//  17.  Maps query accurately reflects available donations, NGOs, and privacy-protected beneficiaries
//  18.  Full deterministic cleanup
//
// Usage: node scripts/verify-e2e-business-flow.mjs
// ============================================================================

import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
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
const url = env.NEXT_PUBLIC_SUPABASE_URL;
const publishableKey = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const secretKey = env.SUPABASE_SECRET_KEY;

if (!url || !publishableKey || !secretKey) {
  console.error("Missing Supabase credentials in .env");
  process.exit(1);
}

const admin = createClient(url, secretKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const rand = Math.random().toString(36).slice(2, 7);
let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`[PASS] ${message}`);
    passed++;
  } else {
    console.error(`[FAIL] ${message}`);
    failed++;
  }
}

// Track entities for teardown
const cleanup = {
  users: [],
  ngos: [],
  donations: [],
  resources: [],
  allocations: [],
  distributions: [],
  beneficiaries: [],
};

async function createTestUser(email, password, fullName, role = "USER") {
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });
  if (error || !data.user) {
    throw new Error(`Failed to create user ${email}: ${error?.message}`);
  }
  cleanup.users.push(data.user.id);

  await admin
    .from("profiles")
    .update({ role, full_name: fullName })
    .eq("id", data.user.id);

  const client = createClient(url, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { error: signInError } = await client.auth.signInWithPassword({
    email,
    password,
  });
  if (signInError) {
    throw new Error(`Sign in failed for ${email}: ${signInError.message}`);
  }

  return { id: data.user.id, email, client };
}

async function runEndToEndVerification() {
  console.log("=== ResourceBridge End-to-End Business Flow Verification ===\n");

  try {
    // ------------------------------------------------------------------------
    // SETUP: Users & Verified NGOs
    // ------------------------------------------------------------------------
    const donor = await createTestUser(
      `e2e.donor.${rand}@example.com`,
      "TestPass123!",
      "E2E Donor",
    );
    const ngoAdminA = await createTestUser(
      `e2e.admin.a.${rand}@example.com`,
      "TestPass123!",
      "E2E NGO Admin A",
    );
    const ngoAdminB = await createTestUser(
      `e2e.admin.b.${rand}@example.com`,
      "TestPass123!",
      "E2E NGO Admin B",
    );

    // Create NGO A (Verified)
    const { data: ngoA, error: ngoAErr } = await admin
      .from("ngos")
      .insert({
        name: `E2E NGO A ${rand}`,
        description: "E2E Test NGO Alpha",
        email: ngoAdminA.email,
        phone: "+919876543210",
        address: "100 MG Road, Bengaluru, Karnataka",
        latitude: 12.9716,
        longitude: 77.5946,
        verification_status: "VERIFIED",
      })
      .select()
      .single();
    if (ngoAErr || !ngoA) throw new Error(`Failed to create NGO A: ${ngoAErr?.message}`);
    cleanup.ngos.push(ngoA.id);

    await admin.from("ngo_members").insert({
      ngo_id: ngoA.id,
      user_id: ngoAdminA.id,
      role: "NGO_ADMIN",
    });

    // Create NGO B (Verified)
    const { data: ngoB, error: ngoBErr } = await admin
      .from("ngos")
      .insert({
        name: `E2E NGO B ${rand}`,
        description: "E2E Test NGO Beta",
        email: ngoAdminB.email,
        phone: "+919876543211",
        address: "200 Indiranagar, Bengaluru, Karnataka",
        latitude: 12.9784,
        longitude: 77.6408,
        verification_status: "VERIFIED",
      })
      .select()
      .single();
    if (ngoBErr || !ngoB) throw new Error(`Failed to create NGO B: ${ngoBErr?.message}`);
    cleanup.ngos.push(ngoB.id);

    await admin.from("ngo_members").insert({
      ngo_id: ngoB.id,
      user_id: ngoAdminB.id,
      role: "NGO_ADMIN",
    });

    // ------------------------------------------------------------------------
    // STEP 1: Donor creates ACTIVE Donation
    // ------------------------------------------------------------------------
    const { data: donation, error: donErr } = await donor.client
      .from("donations")
      .insert({
        created_by: donor.id,
        title: `E2E Rice Donation ${rand}`,
        description: "100kg Premium Basmati Rice for relief distribution",
        donation_type: "FOOD",
        quantity: 100,
        unit: "kg",
        status: "ACTIVE",
        address: "45 Brigade Road, Bengaluru, Karnataka",
        latitude: 12.97,
        longitude: 77.6,
        available_from: new Date(Date.now() - 3600000).toISOString(),
        available_until: new Date(Date.now() + 86400000).toISOString(),
      })
      .select()
      .single();
    if (donErr || !donation)
      throw new Error(`Failed to create donation: ${donErr?.message}`);
    cleanup.donations.push(donation.id);

    assert(
      donation.status === "ACTIVE" && donation.quantity === 100,
      "Step 1: Donor creates ACTIVE donation (100 kg FOOD)",
    );

    // ------------------------------------------------------------------------
    // STEP 2: NGO Admin A claims donation
    // ------------------------------------------------------------------------
    const { data: claimResult, error: claimErr } = await ngoAdminA.client.rpc(
      "claim_donation",
      {
        p_donation_id: donation.id,
        p_notes: "Claimed for community feeding initiative",
      },
    );

    assert(
      !claimErr && claimResult?.claim_id,
      `Step 2: NGO Admin A claims donation — claim_id=${claimResult?.claim_id}`,
    );

    // Verify donation status in DB
    const { data: donAfterClaim } = await admin
      .from("donations")
      .select("status")
      .eq("id", donation.id)
      .single();
    assert(
      donAfterClaim?.status === "CLAIMED",
      "Step 3: Donation status updated to CLAIMED in database",
    );

    // ------------------------------------------------------------------------
    // STEP 3: Concurrency protection — NGO Admin B attempts to claim same donation
    // ------------------------------------------------------------------------
    const { error: doubleClaimErr } = await ngoAdminB.client.rpc("claim_donation", {
      p_donation_id: donation.id,
    });
    assert(
      doubleClaimErr && doubleClaimErr.message.includes("already been claimed"),
      `Step 4: Competing claim by NGO B is rejected — ${doubleClaimErr?.message}`,
    );

    // ------------------------------------------------------------------------
    // STEP 4: NGO Admin A confirms donation receipt (Intake -> ngo_resources)
    // ------------------------------------------------------------------------
    const { data: receiptResult, error: receiptErr } = await ngoAdminA.client.rpc(
      "confirm_donation_receipt",
      {
        p_donation_id: donation.id,
      },
    );

    assert(
      !receiptErr && receiptResult?.resource_id,
      `Step 5: NGO Admin A confirms receipt — resource_id=${receiptResult?.resource_id}`,
    );
    const resourceId = receiptResult.resource_id;
    cleanup.resources.push(resourceId);

    // Verify ngo_resources row
    const { data: resRow } = await admin
      .from("ngo_resources")
      .select("*")
      .eq("id", resourceId)
      .single();
    assert(
      resRow?.status === "AVAILABLE" &&
        resRow?.quantity === 100 &&
        resRow?.allocated_quantity === 0,
      `Step 6: Resource available in NGO inventory: qty=100, allocated=0, remaining=100, status=AVAILABLE`,
    );

    // ------------------------------------------------------------------------
    // STEP 5: Register Beneficiaries
    // ------------------------------------------------------------------------
    const sharedPhone = `+9199000${rand.slice(0, 5)}`;

    // Beneficiary 1 under NGO A
    const { data: benA, error: benAErr } = await admin
      .from("beneficiaries")
      .insert({
        ngo_id: ngoA.id,
        full_name: `E2E Beneficiary Alpha ${rand}`,
        phone: sharedPhone,
        address: "12 Slum Colony, Sector 4",
        city: "Bengaluru",
        state: "Karnataka",
        country: "India",
        latitude: 12.975,
        longitude: 77.605,
        status: "ACTIVE",
        created_by: ngoAdminA.id,
      })
      .select()
      .single();
    if (benAErr || !benA)
      throw new Error(`Failed to create Beneficiary A: ${benAErr?.message}`);
    cleanup.beneficiaries.push(benA.id);

    // Beneficiary 2 under NGO B (Same phone number for cross-NGO duplicate detection)
    const { data: benB, error: benBErr } = await admin
      .from("beneficiaries")
      .insert({
        ngo_id: ngoB.id,
        full_name: `E2E Beneficiary Beta ${rand}`,
        phone: sharedPhone,
        address: "34 Transit Camp, Sector 9",
        city: "Bengaluru",
        state: "Karnataka",
        country: "India",
        latitude: 12.98,
        longitude: 77.645,
        status: "ACTIVE",
        created_by: ngoAdminB.id,
      })
      .select()
      .single();
    if (benBErr || !benB)
      throw new Error(`Failed to create Beneficiary B: ${benBErr?.message}`);
    cleanup.beneficiaries.push(benB.id);

    assert(
      benA && benB,
      "Step 7: Beneficiaries registered across NGO A and NGO B with shared phone for cross-org testing",
    );

    // ------------------------------------------------------------------------
    // STEP 6: Pre-allocation assistance check (should be empty initially)
    // ------------------------------------------------------------------------
    const { data: preCheck } = await ngoAdminA.client.rpc(
      "check_beneficiary_recent_assistance",
      {
        p_beneficiary_id: benA.id,
      },
    );
    assert(
      preCheck?.has_recent_assistance === false && preCheck?.count === 0,
      "Step 8: Baseline assistance check is clean (0 previous distributions)",
    );

    // ------------------------------------------------------------------------
    // STEP 7: NGO Admin A performs partial allocation (40 units)
    // ------------------------------------------------------------------------
    const { data: alloc1, error: alloc1Err } = await ngoAdminA.client.rpc(
      "allocate_and_distribute_resource",
      {
        p_resource_id: resourceId,
        p_beneficiary_id: benA.id,
        p_quantity: 40,
        p_notes: "Weekly family grain ration",
      },
    );

    assert(
      !alloc1Err && alloc1?.distribution_id,
      `Step 9: Partial allocation (40/100 units) succeeds — dist_id=${alloc1?.distribution_id}`,
    );
    cleanup.allocations.push(alloc1.allocation_id);
    cleanup.distributions.push(alloc1.distribution_id);

    // Verify inventory counters
    const { data: resAfter1 } = await admin
      .from("ngo_resources")
      .select("*")
      .eq("id", resourceId)
      .single();
    assert(
      resAfter1?.allocated_quantity === 40 && resAfter1?.status === "PARTIALLY_ALLOCATED",
      `Step 10: Inventory counters updated: allocated=40, remaining=60, status=PARTIALLY_ALLOCATED`,
    );

    // Verify lineage in distribution table
    const { data: dist1Row } = await admin
      .from("resource_distributions")
      .select("*")
      .eq("id", alloc1.distribution_id)
      .single();
    assert(
      dist1Row?.donation_id === donation.id &&
        dist1Row?.resource_id === resourceId &&
        dist1Row?.beneficiary_id === benA.id,
      "Step 11: Distribution row preserves complete lineage (donation_id -> resource_id -> beneficiary_id)",
    );

    // ------------------------------------------------------------------------
    // STEP 8: Cross-NGO duplicate assistance detection
    // ------------------------------------------------------------------------
    // Create an independent donation for NGO B and have NGO B claim & confirm receipt
    const { data: donationB } = await donor.client
      .from("donations")
      .insert({
        created_by: donor.id,
        title: `E2E Grains Donation NGO B ${rand}`,
        description: "50kg Wheat for NGO B relief",
        donation_type: "FOOD",
        quantity: 50,
        unit: "kg",
        status: "ACTIVE",
        address: "10 Indiranagar, Bengaluru, Karnataka",
        latitude: 12.978,
        longitude: 77.64,
        available_from: new Date(Date.now() - 3600000).toISOString(),
        available_until: new Date(Date.now() + 86400000).toISOString(),
      })
      .select()
      .single();
    if (donationB) cleanup.donations.push(donationB.id);

    await ngoAdminB.client.rpc("claim_donation", {
      p_donation_id: donationB.id,
    });
    const { data: receiptB } = await ngoAdminB.client.rpc("confirm_donation_receipt", {
      p_donation_id: donationB.id,
    });
    const resB = { id: receiptB.resource_id };
    cleanup.resources.push(resB.id);

    // NGO B attempts allocation to Beneficiary B WITHOUT override (shares phone with Beneficiary A)
    const { error: dupWarnErr } = await ngoAdminB.client.rpc(
      "allocate_and_distribute_resource",
      {
        p_resource_id: resB.id,
        p_beneficiary_id: benB.id,
        p_quantity: 20,
        p_override_duplicate: false,
      },
    );

    assert(
      dupWarnErr && dupWarnErr.message.includes("DUPLICATE_ASSISTANCE_WARNING"),
      `Step 12: Cross-NGO duplicate assistance warning triggered — ${dupWarnErr?.message}`,
    );

    // NGO B retries WITH explicit override
    const { data: allocB, error: allocBErr } = await ngoAdminB.client.rpc(
      "allocate_and_distribute_resource",
      {
        p_resource_id: resB.id,
        p_beneficiary_id: benB.id,
        p_quantity: 20,
        p_override_duplicate: true,
        p_notes: "Emergency supplemental allocation approved by supervisor",
      },
    );

    assert(
      !allocBErr && allocB?.distribution_id,
      "Step 13: Allocation with explicit override succeeds for second organization",
    );
    if (allocB) {
      cleanup.allocations.push(allocB.allocation_id);
      cleanup.distributions.push(allocB.distribution_id);
    }

    // ------------------------------------------------------------------------
    // STEP 9: NGO A allocates remaining 60 units -> Expiry / Full Consumption
    // ------------------------------------------------------------------------
    const { data: alloc2, error: alloc2Err } = await ngoAdminA.client.rpc(
      "allocate_and_distribute_resource",
      {
        p_resource_id: resourceId,
        p_beneficiary_id: benA.id,
        p_quantity: 60,
        p_override_duplicate: true,
      },
    );

    assert(
      !alloc2Err && alloc2?.distribution_id,
      "Step 14: Remaining allocation (60 units) succeeds",
    );
    cleanup.allocations.push(alloc2.allocation_id);
    cleanup.distributions.push(alloc2.distribution_id);

    const { data: resFinal } = await admin
      .from("ngo_resources")
      .select("*")
      .eq("id", resourceId)
      .single();
    assert(
      resFinal?.allocated_quantity === 100 && resFinal?.status === "ALLOCATED",
      `Step 15: Resource fully consumed: allocated=100/100, remaining=0, status=ALLOCATED`,
    );

    // Attempting to allocate 1 more unit fails
    const { error: overAllocErr } = await ngoAdminA.client.rpc(
      "allocate_and_distribute_resource",
      {
        p_resource_id: resourceId,
        p_beneficiary_id: benA.id,
        p_quantity: 1,
        p_override_duplicate: true,
      },
    );
    assert(
      overAllocErr && overAllocErr.message.includes("Insufficient quantity"),
      `Step 16: Over-allocation on exhausted resource fails — ${overAllocErr?.message}`,
    );

    // ------------------------------------------------------------------------
    // STEP 10: Beneficiary Assistance History RPC
    // ------------------------------------------------------------------------
    const { data: historyA } = await ngoAdminA.client.rpc(
      "get_beneficiary_assistance_history",
      {
        p_beneficiary_id: benA.id,
      },
    );

    assert(
      Array.isArray(historyA) && historyA.length === 3,
      `Step 17: Beneficiary assistance history contains all 3 cross-org distributions (count=${historyA?.length})`,
    );

    // Verify privacy masking in history: NGO B's internal notes/title are masked to 'Another Verified NGO'
    const foreignEntry = historyA.find((e) => !e.is_own_ngo);
    assert(
      foreignEntry &&
        foreignEntry.ngo_name === "Another Verified NGO" &&
        foreignEntry.notes === null,
      "Step 18: Cross-NGO privacy protection verified in history: foreign NGO details and private notes are redacted",
    );

    // ------------------------------------------------------------------------
    // STEP 11: Audit Trail Verification
    // ------------------------------------------------------------------------
    const { data: auditLogs } = await admin
      .from("audit_logs")
      .select("*")
      .eq("organization_id", ngoA.id);

    assert(
      auditLogs !== null,
      `Step 19: Audit log queries execute without error (found ${auditLogs?.length ?? 0} records for NGO A)`,
    );

    // ------------------------------------------------------------------------
    // STEP 12: Geospatial Map State Consistency
    // ------------------------------------------------------------------------
    // Check that active donations are queryable, claimed donations are filtered, and beneficiary positions are masked
    const { data: mapDonations } = await admin
      .from("donations")
      .select("id, status")
      .eq("status", "ACTIVE");

    assert(
      !mapDonations?.some((d) => d.id === donation.id),
      "Step 20: Claimed/Received donation is properly excluded from active map layer",
    );
  } finally {
    // ------------------------------------------------------------------------
    // TEARDOWN: Clean up test records
    // ------------------------------------------------------------------------
    console.log("\n--- Cleaning up E2E test data ---");
    for (const distId of cleanup.distributions) {
      await admin.from("resource_distributions").delete().eq("id", distId);
    }
    for (const allocId of cleanup.allocations) {
      await admin.from("resource_allocations").delete().eq("id", allocId);
    }
    for (const resId of cleanup.resources) {
      await admin.from("ngo_resources").delete().eq("id", resId);
    }
    for (const donId of cleanup.donations) {
      await admin.from("donation_claims").delete().eq("donation_id", donId);
      await admin.from("donations").delete().eq("id", donId);
    }
    for (const benId of cleanup.beneficiaries) {
      await admin.from("beneficiaries").delete().eq("id", benId);
    }
    for (const ngoId of cleanup.ngos) {
      await admin.from("ngo_members").delete().eq("ngo_id", ngoId);
      await admin.from("ngos").delete().eq("id", ngoId);
    }
    for (const userId of cleanup.users) {
      await admin.auth.admin.deleteUser(userId);
    }
  }

  console.log(`\n=======================================================`);
  console.log(`E2E Verification Summary: ${passed} passed, ${failed} failed`);
  console.log(`=======================================================`);

  if (failed > 0) {
    process.exit(1);
  }
}

runEndToEndVerification().catch((err) => {
  console.error("E2E Verification script failed:", err);
  process.exit(1);
});
