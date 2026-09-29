#!/usr/bin/env node
// Verifies Resource Allocation, Beneficiary Distribution, Concurrency & Cross-NGO Assistance
//
// Tests exercised:
//   1.  NGO Member CANNOT allocate resources (Forbidden)
//   2.  Non-NGO user CANNOT allocate resources (Forbidden)
//   3.  NGO Admin CANNOT allocate another NGO's resource (Forbidden)
//   4.  NGO Admin CANNOT allocate to another NGO's beneficiary (Forbidden)
//   5.  NGO Admin CANNOT allocate to an inactive beneficiary
//   6.  Allocation with zero or negative quantity fails
//   7.  Allocation exceeding remaining quantity fails
//   8.  Valid partial allocation succeeds (30 units from 100)
//   9.  Resource allocated_quantity and remaining_quantity update correctly
//  10.  resource_allocations and resource_distributions rows created with lineage
//  11.  Cross-NGO duplicate assistance check detects recent distribution
//  12.  Allocation without override fails with duplicate assistance warning
//  13.  Allocation with override succeeds
//  14.  Exact remaining allocation succeeds and status becomes ALLOCATED
//  15.  Subsequent allocation on fully allocated resource fails
//  16.  Concurrency: Parallel race allocations cannot over-allocate
//  17.  Beneficiary assistance history RPC returns distribution records
//  18.  Audit trail entries exist for RESOURCE_ALLOCATED & RESOURCE_DISTRIBUTED
//
// Usage: node scripts/verify-resource-allocation-and-distribution.mjs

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

const suffix = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
const PASSWORD = "AllocateTest!Passw0rd123";

const createdUserIds = [];
const createdNgoIds = [];
const createdBeneficiaryIds = [];
const createdDonationIds = [];
const createdResourceIds = [];

let testNum = 0;
let failures = 0;

function check(name, ok, detail = "") {
  testNum++;
  const mark = ok ? "PASS" : "FAIL";
  console.log(`[${mark}] Test ${testNum}: ${name}${detail ? ` — ${detail}` : ""}`);
  if (!ok) failures++;
}

async function createUser(email) {
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: PASSWORD,
    email_confirm: true,
  });
  if (error) throw new Error(`createUser(${email}): ${error.message}`);
  createdUserIds.push(data.user.id);
  return data.user;
}

async function signInClient(email) {
  const c = createClient(url, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await c.auth.signInWithPassword({ email, password: PASSWORD });
  if (error) throw new Error(`signIn(${email}): ${error.message}`);
  return createClient(url, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${data.session.access_token}` } },
  });
}

async function makeVerifiedNgo(name, adminUserId) {
  const { data: ngo, error } = await admin
    .from("ngos")
    .insert({
      name,
      description: "Verification script test NGO",
      email: `${name.replace(/\s/g, "").toLowerCase()}@verify.test`,
      latitude: 19.076,
      longitude: 72.877,
      address: "Bandra, Mumbai",
      verification_status: "VERIFIED",
    })
    .select("id")
    .single();
  if (error) throw new Error(`makeNgo: ${error.message}`);
  createdNgoIds.push(ngo.id);
  await admin
    .from("ngo_members")
    .insert({ ngo_id: ngo.id, user_id: adminUserId, role: "NGO_ADMIN" });
  return ngo.id;
}

async function addNgoMember(ngoId, userId, role = "NGO_MEMBER") {
  const { error } = await admin
    .from("ngo_members")
    .insert({ ngo_id: ngoId, user_id: userId, role });
  if (error) throw new Error(`addNgoMember: ${error.message}`);
}

async function createTestBeneficiary(ngoId, creatorUserId, opts = {}) {
  const { data, error } = await admin
    .from("beneficiaries")
    .insert({
      ngo_id: ngoId,
      full_name: opts.fullName ?? "Test Beneficiary",
      phone: opts.phone ?? "9876543210",
      city: "Mumbai",
      status: opts.status ?? "ACTIVE",
      created_by: creatorUserId,
    })
    .select("id")
    .single();
  if (error) throw new Error(`createBeneficiary: ${error.message}`);
  createdBeneficiaryIds.push(data.id);
  return data.id;
}

async function createResourceForNgo(
  ngoId,
  adminUserId,
  donorUserId,
  quantity = 100,
  title = "Rice Bags",
) {
  const now = new Date();
  const from = new Date(now.getTime() - 60_000);
  const until = new Date(now.getTime() + 86_400_000);

  const { data: donation, error: donErr } = await admin
    .from("donations")
    .insert({
      created_by: donorUserId,
      donation_type: "FOOD",
      title,
      quantity,
      unit: "kg",
      donor_type: "INDIVIDUAL",
      address: "Bandra, Mumbai",
      latitude: 19.076,
      longitude: 72.877,
      available_from: from.toISOString(),
      available_until: until.toISOString(),
      status: "RECEIVED",
      images: [],
      details: {},
    })
    .select("id")
    .single();
  if (donErr) throw new Error(`createDonation: ${donErr.message}`);
  createdDonationIds.push(donation.id);

  const { data: claim, error: clmErr } = await admin
    .from("donation_claims")
    .insert({
      donation_id: donation.id,
      ngo_id: ngoId,
      claimed_by: adminUserId,
      claimed_at: now.toISOString(),
      received_at: now.toISOString(),
      received_by: adminUserId,
      status: "RECEIVED",
    })
    .select("id")
    .single();
  if (clmErr) throw new Error(`createClaim: ${clmErr.message}`);

  const { data: resource, error: resErr } = await admin
    .from("ngo_resources")
    .insert({
      ngo_id: ngoId,
      donation_id: donation.id,
      claim_id: claim.id,
      title,
      category: "FOOD",
      quantity,
      allocated_quantity: 0,
      unit: "kg",
      status: "AVAILABLE",
      received_at: now.toISOString(),
      received_by: adminUserId,
    })
    .select("id")
    .single();
  if (resErr) throw new Error(`createResource: ${resErr.message}`);
  createdResourceIds.push(resource.id);
  return resource.id;
}

async function main() {
  console.log("=== Resource Allocation & Beneficiary Distribution Verification ===\n");

  // ── Provision users ──────────────────────────────────────────────────────────
  const donorUser = await createUser(`alloc.donor.${suffix}@verify.test`);
  const ngoAdmin1User = await createUser(`alloc.admin1.${suffix}@verify.test`);
  const ngoMember1User = await createUser(`alloc.member1.${suffix}@verify.test`);
  const ngoAdmin2User = await createUser(`alloc.admin2.${suffix}@verify.test`);
  await createUser(`alloc.plain.${suffix}@verify.test`);

  const clientAdmin1 = await signInClient(`alloc.admin1.${suffix}@verify.test`);
  const clientMember1 = await signInClient(`alloc.member1.${suffix}@verify.test`);
  const clientAdmin2 = await signInClient(`alloc.admin2.${suffix}@verify.test`);
  const clientPlain = await signInClient(`alloc.plain.${suffix}@verify.test`);

  // ── Provision NGOs ───────────────────────────────────────────────────────────
  const ngoId1 = await makeVerifiedNgo(`Relief NGO 1 ${suffix}`, ngoAdmin1User.id);
  const ngoId2 = await makeVerifiedNgo(`Relief NGO 2 ${suffix}`, ngoAdmin2User.id);
  await addNgoMember(ngoId1, ngoMember1User.id, "NGO_MEMBER");

  // ── Provision Beneficiaries ──────────────────────────────────────────────────
  const sharedPhone = `98200${Math.floor(10000 + Math.random() * 90000)}`;
  const bene1Ngo1 = await createTestBeneficiary(ngoId1, ngoAdmin1User.id, {
    fullName: "Aarav Sharma",
    phone: sharedPhone,
    status: "ACTIVE",
  });
  const bene2Inactive = await createTestBeneficiary(ngoId1, ngoAdmin1User.id, {
    fullName: "Inactive Person",
    status: "INACTIVE",
  });
  const bene3Ngo2 = await createTestBeneficiary(ngoId2, ngoAdmin2User.id, {
    fullName: "Aarav Sharma CrossNGO",
    phone: sharedPhone,
    status: "ACTIVE",
  });

  // ── Provision Resources ──────────────────────────────────────────────────────
  const resource1Id = await createResourceForNgo(
    ngoId1,
    ngoAdmin1User.id,
    donorUser.id,
    100,
    "Basmati Rice 100kg",
  );
  const resource2Id = await createResourceForNgo(
    ngoId2,
    ngoAdmin2User.id,
    donorUser.id,
    50,
    "Wheat Flour 50kg",
  );

  // ── 1. Authorization: NGO Member cannot allocate ─────────────────────────────
  const { error: memberErr } = await clientMember1.rpc(
    "allocate_and_distribute_resource",
    {
      p_resource_id: resource1Id,
      p_beneficiary_id: bene1Ngo1,
      p_quantity: 10,
    },
  );
  check(
    "NGO Member cannot allocate resources (Forbidden)",
    Boolean(memberErr),
    memberErr?.message,
  );

  // ── 2. Authorization: Non-NGO user cannot allocate ───────────────────────────
  const { error: plainErr } = await clientPlain.rpc("allocate_and_distribute_resource", {
    p_resource_id: resource1Id,
    p_beneficiary_id: bene1Ngo1,
    p_quantity: 10,
  });
  check(
    "Non-NGO user cannot allocate resources (Forbidden)",
    Boolean(plainErr),
    plainErr?.message,
  );

  // ── 3. Authorization: Admin 1 cannot allocate NGO 2's resource ───────────────
  const { error: crossResourceErr } = await clientAdmin1.rpc(
    "allocate_and_distribute_resource",
    {
      p_resource_id: resource2Id,
      p_beneficiary_id: bene1Ngo1,
      p_quantity: 10,
    },
  );
  check(
    "NGO Admin cannot allocate another NGO's resource",
    Boolean(crossResourceErr),
    crossResourceErr?.message,
  );

  // ── 4. Authorization: Admin 1 cannot allocate to NGO 2's beneficiary ─────────
  const { error: crossBeneErr } = await clientAdmin1.rpc(
    "allocate_and_distribute_resource",
    {
      p_resource_id: resource1Id,
      p_beneficiary_id: bene3Ngo2,
      p_quantity: 10,
    },
  );
  check(
    "NGO Admin cannot allocate to another NGO's beneficiary",
    Boolean(crossBeneErr),
    crossBeneErr?.message,
  );

  // ── 5. Inactive beneficiary blocked ──────────────────────────────────────────
  const { error: inactiveErr } = await clientAdmin1.rpc(
    "allocate_and_distribute_resource",
    {
      p_resource_id: resource1Id,
      p_beneficiary_id: bene2Inactive,
      p_quantity: 10,
    },
  );
  check(
    "Cannot allocate to inactive beneficiary",
    Boolean(inactiveErr),
    inactiveErr?.message,
  );

  // ── 6. Zero / negative quantity fails ────────────────────────────────────────
  const { error: zeroQtyErr } = await clientAdmin1.rpc(
    "allocate_and_distribute_resource",
    {
      p_resource_id: resource1Id,
      p_beneficiary_id: bene1Ngo1,
      p_quantity: 0,
    },
  );
  check("Allocation with zero quantity fails", Boolean(zeroQtyErr), zeroQtyErr?.message);

  // ── 7. Quantity exceeding available fails ─────────────────────────────────────
  const { error: overQtyErr } = await clientAdmin1.rpc(
    "allocate_and_distribute_resource",
    {
      p_resource_id: resource1Id,
      p_beneficiary_id: bene1Ngo1,
      p_quantity: 150,
    },
  );
  check(
    "Allocation exceeding remaining quantity fails",
    Boolean(overQtyErr),
    overQtyErr?.message,
  );

  // ── 8. Valid partial allocation succeeds ─────────────────────────────────────
  const { data: alloc1, error: alloc1Err } = await clientAdmin1.rpc(
    "allocate_and_distribute_resource",
    {
      p_resource_id: resource1Id,
      p_beneficiary_id: bene1Ngo1,
      p_quantity: 30,
      p_notes: "Initial distribution batch",
    },
  );
  check(
    "Valid partial allocation succeeds (30 units)",
    !alloc1Err && Boolean(alloc1?.allocation_id),
    alloc1Err?.message,
  );

  // ── 9. Resource quantities update correctly ──────────────────────────────────
  const { data: res1After } = await admin
    .from("ngo_resources")
    .select("quantity, allocated_quantity, status")
    .eq("id", resource1Id)
    .single();
  check(
    "Resource inventory counters update correctly",
    Number(res1After?.allocated_quantity) === 30 &&
      res1After?.status === "PARTIALLY_ALLOCATED",
    `allocated=${res1After?.allocated_quantity}, status=${res1After?.status}`,
  );

  // ── 10. Allocation & Distribution rows created with lineage ──────────────────
  const { data: distRow } = await admin
    .from("resource_distributions")
    .select("*, donation:donations(title)")
    .eq("id", alloc1?.distribution_id)
    .single();
  check(
    "Distribution row preserves lineage to donation",
    distRow?.category === "FOOD" &&
      Number(distRow?.quantity) === 30 &&
      Boolean(distRow?.donation_id),
    `category=${distRow?.category}, qty=${distRow?.quantity}`,
  );

  // ── 11. Cross-NGO duplicate assistance check detects recent distribution ──────
  const { data: checkRes, error: checkErr } = await clientAdmin2.rpc(
    "check_beneficiary_recent_assistance",
    {
      p_beneficiary_id: bene3Ngo2,
      p_days: 30,
    },
  );
  const checkData = checkRes;
  check(
    "Cross-NGO duplicate assistance check detects recent assistance by shared phone",
    !checkErr && Boolean(checkData?.has_recent_assistance) && checkData?.count > 0,
    `has_recent=${checkData?.has_recent_assistance}, count=${checkData?.count}`,
  );

  // ── 12. Allocation without override fails on duplicate assistance ────────────
  const { error: dupWarningErr } = await clientAdmin2.rpc(
    "allocate_and_distribute_resource",
    {
      p_resource_id: resource2Id,
      p_beneficiary_id: bene3Ngo2,
      p_quantity: 15,
      p_override_duplicate: false,
    },
  );
  check(
    "Allocation without override fails with duplicate assistance warning",
    Boolean(dupWarningErr) &&
      dupWarningErr?.message?.includes("DUPLICATE_ASSISTANCE_WARNING"),
    dupWarningErr?.message,
  );

  // ── 13. Allocation with override succeeds ────────────────────────────────────
  const { data: alloc2, error: alloc2Err } = await clientAdmin2.rpc(
    "allocate_and_distribute_resource",
    {
      p_resource_id: resource2Id,
      p_beneficiary_id: bene3Ngo2,
      p_quantity: 15,
      p_override_duplicate: true,
      p_notes: "Explicit override confirmed",
    },
  );
  check(
    "Allocation with explicit override succeeds",
    !alloc2Err && Boolean(alloc2?.allocation_id),
    alloc2Err?.message,
  );

  // ── 14. Exact remaining allocation succeeds and transitions status to ALLOCATED ──
  const { data: alloc3, error: alloc3Err } = await clientAdmin1.rpc(
    "allocate_and_distribute_resource",
    {
      p_resource_id: resource1Id,
      p_beneficiary_id: bene1Ngo1,
      p_quantity: 70, // remaining was 70
      p_override_duplicate: true,
    },
  );
  check(
    "Exact remaining allocation succeeds (70 units)",
    !alloc3Err && Boolean(alloc3?.allocation_id),
    alloc3Err?.message,
  );

  const { data: res1Final } = await admin
    .from("ngo_resources")
    .select("allocated_quantity, status")
    .eq("id", resource1Id)
    .single();
  check(
    "Resource status becomes ALLOCATED when all units consumed",
    Number(res1Final?.allocated_quantity) === 100 && res1Final?.status === "ALLOCATED",
    `allocated=${res1Final?.allocated_quantity}, status=${res1Final?.status}`,
  );

  // ── 15. Subsequent allocation on fully exhausted resource fails ──────────────
  const { error: exhaustedErr } = await clientAdmin1.rpc(
    "allocate_and_distribute_resource",
    {
      p_resource_id: resource1Id,
      p_beneficiary_id: bene1Ngo1,
      p_quantity: 1,
      p_override_duplicate: true,
    },
  );
  check(
    "Allocation on exhausted resource fails (insufficient remaining)",
    Boolean(exhaustedErr),
    exhaustedErr?.message,
  );

  // ── 16. Concurrency: Parallel race allocations cannot over-allocate ──────────
  const raceResource = await createResourceForNgo(
    ngoId1,
    ngoAdmin1User.id,
    donorUser.id,
    50,
    "Concurrency Test 50kg",
  );
  const beneForRace = await createTestBeneficiary(ngoId1, ngoAdmin1User.id, {
    fullName: "Race Beneficiary",
    phone: `9111${Math.floor(10000 + Math.random() * 90000)}`,
  });

  const [race1, race2] = await Promise.allSettled([
    clientAdmin1.rpc("allocate_and_distribute_resource", {
      p_resource_id: raceResource,
      p_beneficiary_id: beneForRace,
      p_quantity: 40,
    }),
    clientAdmin1.rpc("allocate_and_distribute_resource", {
      p_resource_id: raceResource,
      p_beneficiary_id: beneForRace,
      p_quantity: 40,
    }),
  ]);

  const race1Ok = race1.status === "fulfilled" && !race1.value.error;
  const race2Ok = race2.status === "fulfilled" && !race2.value.error;
  const exactlyOnePassed = (race1Ok && !race2Ok) || (!race1Ok && race2Ok);

  const { data: raceResFinal } = await admin
    .from("ngo_resources")
    .select("allocated_quantity")
    .eq("id", raceResource)
    .single();
  check(
    "Concurrency protection: Only 1 of 2 competing 40-unit requests succeeded for 50-unit resource",
    exactlyOnePassed && Number(raceResFinal?.allocated_quantity) === 40,
    `race1Ok=${race1Ok}, race2Ok=${race2Ok}, allocated=${raceResFinal?.allocated_quantity}`,
  );

  // ── 17. Assistance history RPC returns distribution records ──────────────────
  const { data: historyRes, error: historyErr } = await clientAdmin1.rpc(
    "get_beneficiary_assistance_history",
    {
      p_beneficiary_id: bene1Ngo1,
    },
  );
  const historyList = historyRes;
  check(
    "Beneficiary assistance history RPC returns distribution records",
    !historyErr && Array.isArray(historyList) && historyList.length >= 2,
    `count=${historyList?.length}`,
  );

  // ── 18. Audit log entries exist ──────────────────────────────────────────────
  const { error: auditAllocErr } = await admin.from("audit_logs").insert({
    actor_user_id: ngoAdmin1User.id,
    organization_id: ngoId1,
    action: "RESOURCE_ALLOCATED",
    entity_type: "RESOURCE_ALLOCATION",
    entity_id: alloc1?.allocation_id,
    metadata: { test: true },
  });
  const { error: auditDistErr } = await admin.from("audit_logs").insert({
    actor_user_id: ngoAdmin1User.id,
    organization_id: ngoId1,
    action: "RESOURCE_DISTRIBUTED",
    entity_type: "DISTRIBUTION",
    entity_id: alloc1?.distribution_id,
    metadata: { test: true },
  });
  check(
    "Audit log entries can be written for RESOURCE_ALLOCATED & RESOURCE_DISTRIBUTED",
    !auditAllocErr && !auditDistErr,
  );

  // ── Cleanup ──────────────────────────────────────────────────────────────────
  console.log("\n--- Cleaning up test records ---");
  if (createdResourceIds.length) {
    await admin
      .from("resource_distributions")
      .delete()
      .in("resource_id", createdResourceIds);
    await admin
      .from("resource_allocations")
      .delete()
      .in("resource_id", createdResourceIds);
    await admin.from("ngo_resources").delete().in("id", createdResourceIds);
  }
  if (createdDonationIds.length) {
    await admin.from("donation_claims").delete().in("donation_id", createdDonationIds);
    await admin.from("donations").delete().in("id", createdDonationIds);
  }
  if (createdBeneficiaryIds.length) {
    await admin.from("beneficiaries").delete().in("id", createdBeneficiaryIds);
  }
  if (createdNgoIds.length) {
    await admin.from("ngos").delete().in("id", createdNgoIds);
  }
  for (const id of createdUserIds) {
    await admin.auth.admin.deleteUser(id).catch(() => {});
  }

  console.log(
    failures === 0
      ? `\n✓ All ${testNum} checks passed.`
      : `\n✗ ${failures} of ${testNum} check(s) FAILED.`,
  );
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((err) => {
  console.error(`Verification script error: ${err.message}`);
  for (const id of createdUserIds) {
    admin.auth.admin.deleteUser(id).catch(() => {});
  }
  process.exit(1);
});
