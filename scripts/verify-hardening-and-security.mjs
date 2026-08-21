#!/usr/bin/env node
// Comprehensive Hardening & Security Isolation Verification Suite
// Validates:
//   * 5 Identity Matrix States (Unauthenticated, General User, NGO Admin, NGO Member, Platform Admin)
//   * 10 Critical Security Scenarios (A through J)
//   * 0-or-1 NGO Membership Invariant Enforcement
//   * Client Identity / Organization Spoofing Rejection
//   * Audit Logging Immutability & Context Derivation
//
// Usage: node scripts/verify-hardening-and-security.mjs

import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import crypto from "crypto";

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

// Dedicated unauthenticated client (never signed in)
const unauthenticatedClient = createClient(url, publishableKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const timestamp = Date.now();
const PASSWORD = "Hardened!Passw0rd123";
const createdUserIds = [];
const createdNgoIds = [];

let failures = 0;
function check(testNum, name, ok, detail = "") {
  const mark = ok ? "PASS" : "FAIL";
  console.log(`[${mark}] Test ${testNum}: ${name}${detail ? ` — ${detail}` : ""}`);
  if (!ok) failures += 1;
}

async function provisionUser(email, fullName = "Hardening Test User") {
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: PASSWORD,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });
  if (error) throw new Error(`createUser(${email}) failed: ${error.message}`);
  createdUserIds.push(data.user.id);
  return data.user;
}

async function signIn(email) {
  const authClient = createClient(url, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await authClient.auth.signInWithPassword({
    email,
    password: PASSWORD,
  });
  if (error) throw new Error(`signIn(${email}) failed: ${error.message}`);
  return data.session;
}

function createAuthClient(session) {
  return createClient(url, publishableKey, {
    global: { headers: { Authorization: `Bearer ${session.access_token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function main() {
  console.log("--- Starting Hardening & Security Verification Suite (Prompt 9) ---\n");

  // =========================================================================
  // SETUP: Provision Test Entities
  // =========================================================================
  // 1. Platform Admin
  const platformAdminEmail = `hardened.admin.${timestamp}@resourcebridge.org`;
  const platformAdminUser = await provisionUser(
    platformAdminEmail,
    "Hardened Platform Admin",
  );
  await admin
    .from("profiles")
    .update({ role: "PLATFORM_ADMIN" })
    .eq("id", platformAdminUser.id);
  const platformAdminSession = await signIn(platformAdminEmail);
  const platformAdminClient = createAuthClient(platformAdminSession);

  // 2. General User (No NGO)
  const generalUserEmail = `hardened.user.${timestamp}@resourcebridge.org`;
  const generalUser = await provisionUser(generalUserEmail, "General Platform User");
  const generalUserSession = await signIn(generalUserEmail);
  const generalUserClient = createAuthClient(generalUserSession);

  // 3. NGO A: Admin & Member
  const ngoAAdminEmail = `hardened.ngoa.admin.${timestamp}@resourcebridge.org`;
  const ngoAMemberEmail = `hardened.ngoa.member.${timestamp}@resourcebridge.org`;
  const ngoAAdminUser = await provisionUser(ngoAAdminEmail, "NGO A Admin");
  const ngoAMemberUser = await provisionUser(ngoAMemberEmail, "NGO A Member");
  const ngoAAdminSession = await signIn(ngoAAdminEmail);
  const ngoAMemberSession = await signIn(ngoAMemberEmail);
  const ngoAAdminClient = createAuthClient(ngoAAdminSession);
  const ngoAMemberClient = createAuthClient(ngoAMemberSession);

  const { data: ngoA } = await admin
    .from("ngos")
    .insert({
      name: `Hardened NGO Alpha ${timestamp}`,
      verification_status: "VERIFIED",
    })
    .select()
    .single();
  createdNgoIds.push(ngoA.id);

  await admin.from("ngo_members").insert([
    { ngo_id: ngoA.id, user_id: ngoAAdminUser.id, role: "NGO_ADMIN" },
    { ngo_id: ngoA.id, user_id: ngoAMemberUser.id, role: "NGO_MEMBER" },
  ]);

  // 4. NGO B: Admin
  const ngoBAdminEmail = `hardened.ngob.admin.${timestamp}@resourcebridge.org`;
  const ngoBAdminUser = await provisionUser(ngoBAdminEmail, "NGO B Admin");
  const ngoBAdminSession = await signIn(ngoBAdminEmail);
  const ngoBAdminClient = createAuthClient(ngoBAdminSession);

  const { data: ngoB } = await admin
    .from("ngos")
    .insert({
      name: `Hardened NGO Beta ${timestamp}`,
      verification_status: "VERIFIED",
    })
    .select()
    .single();
  createdNgoIds.push(ngoB.id);

  await admin
    .from("ngo_members")
    .insert([{ ngo_id: ngoB.id, user_id: ngoBAdminUser.id, role: "NGO_ADMIN" }]);

  // 5. Pending NGO with Pending Admin (for self-service verification tampering test)
  const pendingNgoAdminEmail = `hardened.pending.admin.${timestamp}@resourcebridge.org`;
  const pendingNgoAdminUser = await provisionUser(
    pendingNgoAdminEmail,
    "Pending NGO Admin",
  );
  const pendingNgoAdminSession = await signIn(pendingNgoAdminEmail);
  const pendingNgoAdminClient = createAuthClient(pendingNgoAdminSession);

  const { data: ngoPending } = await admin
    .from("ngos")
    .insert({
      name: `Hardened Pending Org ${timestamp}`,
      verification_status: "PENDING",
    })
    .select()
    .single();
  createdNgoIds.push(ngoPending.id);

  await admin
    .from("ngo_members")
    .insert([
      { ngo_id: ngoPending.id, user_id: pendingNgoAdminUser.id, role: "NGO_ADMIN" },
    ]);

  // =========================================================================
  // PART 1: 5 Identity Matrix States Verification
  // =========================================================================
  console.log(">> Part 1: Identity Matrix (5 States)");

  // State 1: Unauthenticated Visitor
  const { data: unauthMembers } = await unauthenticatedClient
    .from("ngo_members")
    .select("*");
  const { data: unauthBeneficiaries } = await unauthenticatedClient
    .from("beneficiaries")
    .select("*");
  check(
    1,
    "State 1 (Unauthenticated): Protected tables return 0 rows to unauthenticated visitors",
    (unauthMembers?.length ?? 0) === 0 && (unauthBeneficiaries?.length ?? 0) === 0,
  );

  // State 2: General USER without NGO
  const { data: generalProfile } = await generalUserClient
    .from("profiles")
    .select("role")
    .eq("id", generalUser.id)
    .single();
  const { data: generalMembership } = await generalUserClient
    .from("ngo_members")
    .select("*")
    .eq("user_id", generalUser.id)
    .maybeSingle();

  check(
    2,
    "State 2 (General User): Platform role is USER and holds 0 NGO memberships",
    generalProfile?.role === "USER" && generalMembership === null,
  );

  // State 3: USER + NGO_ADMIN
  const { data: ngoAAdminMemberRow } = await ngoAAdminClient
    .from("ngo_members")
    .select("role, ngo_id")
    .eq("user_id", ngoAAdminUser.id)
    .single();

  check(
    3,
    "State 3 (NGO Admin): Correctly holds NGO_ADMIN role linked to verified NGO A",
    ngoAAdminMemberRow?.role === "NGO_ADMIN" && ngoAAdminMemberRow?.ngo_id === ngoA.id,
  );

  // State 4: USER + NGO_MEMBER
  const { data: ngoAMemberRow } = await ngoAMemberClient
    .from("ngo_members")
    .select("role, ngo_id")
    .eq("user_id", ngoAMemberUser.id)
    .single();

  check(
    4,
    "State 4 (NGO Member): Correctly holds NGO_MEMBER role linked to verified NGO A",
    ngoAMemberRow?.role === "NGO_MEMBER" && ngoAMemberRow?.ngo_id === ngoA.id,
  );

  // State 5: PLATFORM_ADMIN
  const { data: adminProfile } = await platformAdminClient
    .from("profiles")
    .select("role")
    .eq("id", platformAdminUser.id)
    .single();
  const { data: adminMembership } = await platformAdminClient
    .from("ngo_members")
    .select("*")
    .eq("user_id", platformAdminUser.id)
    .maybeSingle();

  check(
    5,
    "State 5 (Platform Admin): Platform role is PLATFORM_ADMIN and belongs to 0 NGOs",
    adminProfile?.role === "PLATFORM_ADMIN" && adminMembership === null,
  );

  // =========================================================================
  // PART 2: 10 Required Security Scenarios (A through J)
  // =========================================================================
  console.log("\n>> Part 2: 10 Critical Security Scenarios (A through J)");

  // SCENARIO A: General User attempts to create NGO invitation (RLS blocks insert)
  const { error: scenAErr } = await generalUserClient.from("ngo_invitations").insert({
    ngo_id: ngoA.id,
    email: "scena@test.com",
    role: "NGO_MEMBER",
    token: crypto.randomBytes(32).toString("hex"),
    invited_by: generalUser.id,
    expires_at: new Date(Date.now() + 86400000).toISOString(),
  });
  check(
    6,
    "Scenario A: General User without NGO is blocked from creating NGO invitations",
    Boolean(scenAErr),
    scenAErr?.message,
  );

  // SCENARIO B: NGO Member attempts to create NGO invitation (RLS blocks non-admin)
  const { error: scenBErr } = await ngoAMemberClient.from("ngo_invitations").insert({
    ngo_id: ngoA.id,
    email: "scenb@test.com",
    role: "NGO_MEMBER",
    token: crypto.randomBytes(32).toString("hex"),
    invited_by: ngoAMemberUser.id,
    expires_at: new Date(Date.now() + 86400000).toISOString(),
  });
  check(
    7,
    "Scenario B: NGO Member is blocked from creating NGO invitations",
    Boolean(scenBErr),
    scenBErr?.message,
  );

  // SCENARIO C: NGO A Admin attempts to query or modify NGO B beneficiaries
  const { data: benB } = await admin
    .from("beneficiaries")
    .insert({
      ngo_id: ngoB.id,
      full_name: "Protected Recipient in NGO B",
      status: "ACTIVE",
      created_by: ngoBAdminUser.id,
    })
    .select()
    .single();

  const { data: readBAuthorized } = await ngoBAdminClient
    .from("beneficiaries")
    .select("*")
    .eq("id", benB.id);

  const { data: crossReadB } = await ngoAAdminClient
    .from("beneficiaries")
    .select("*")
    .eq("id", benB.id);

  const { data: crossUpdateData } = await ngoAAdminClient
    .from("beneficiaries")
    .update({ full_name: "Tampered Name" })
    .eq("id", benB.id)
    .select();

  check(
    8,
    "Scenario C: NGO A Admin cannot read or modify NGO B beneficiaries (RLS isolation)",
    (readBAuthorized?.length ?? 0) === 1 &&
      (crossReadB?.length ?? 0) === 0 &&
      (crossUpdateData?.length ?? 0) === 0,
  );

  // SCENARIO D: General User attempts to modify NGO verification status (RLS blocks row update)
  const { data: scenDData } = await generalUserClient
    .from("ngos")
    .update({ verification_status: "VERIFIED" })
    .eq("id", ngoA.id)
    .select();
  check(
    9,
    "Scenario D: General User is blocked from modifying NGO verification status (0 rows modified)",
    (scenDData?.length ?? 0) === 0,
  );

  // SCENARIO E: NGO Admin of PENDING NGO attempts to self-verify (Trigger raises exception)
  const { error: scenEErr } = await pendingNgoAdminClient
    .from("ngos")
    .update({ verification_status: "VERIFIED" })
    .eq("id", ngoPending.id);
  check(
    10,
    "Scenario E: NGO Admin is blocked from self-verifying (Trigger raises exception)",
    Boolean(scenEErr) &&
      scenEErr.message.includes(
        "Only a platform admin can modify NGO verification state",
      ),
    scenEErr?.message,
  );

  // SCENARIO F: Client spoofing actor_user_id (RLS ensures user can only mutate own rows)
  const { data: scenFData } = await ngoAAdminClient
    .from("profiles")
    .update({ full_name: "Hacked Admin" })
    .eq("id", platformAdminUser.id)
    .select();
  check(
    11,
    "Scenario F: Client cannot modify another user's profile by supplying arbitrary user ID (0 rows modified)",
    (scenFData?.length ?? 0) === 0,
  );
  const { data: verifyAdminProfile } = await admin
    .from("profiles")
    .select("full_name")
    .eq("id", platformAdminUser.id)
    .single();
  check(
    12,
    "Scenario F (Integrity): Target user profile remained completely unmodified",
    verifyAdminProfile?.full_name === "Hardened Platform Admin",
  );

  // SCENARIO G: Client spoofing organization_id (Attempting to insert beneficiary into NGO B with NGO A session)
  const { error: scenGErr } = await ngoAAdminClient.from("beneficiaries").insert({
    ngo_id: ngoB.id,
    full_name: "Spoofed Org Beneficiary",
    status: "ACTIVE",
    created_by: ngoAAdminUser.id,
  });
  check(
    13,
    "Scenario G: Client cannot insert records into another NGO by spoofing organization_id",
    Boolean(scenGErr),
    scenGErr?.message,
  );

  // SCENARIO H: Client attempts to directly create audit log record
  const { error: scenHErr } = await ngoAAdminClient.from("audit_logs").insert({
    actor_user_id: ngoAAdminUser.id,
    organization_id: ngoA.id,
    action: "MALICIOUS_CLIENT_AUDIT",
    entity_type: "NGO",
  });
  check(
    14,
    "Scenario H: Client connection is blocked from direct INSERT into audit_logs",
    Boolean(scenHErr),
    scenHErr?.message,
  );

  // SCENARIO I: Client attempts to UPDATE an audit record (Immutability trigger block)
  const { data: legitimateAudit } = await admin
    .from("audit_logs")
    .insert({
      actor_user_id: ngoAAdminUser.id,
      organization_id: ngoA.id,
      action: "NGO_CREATED",
      entity_type: "NGO",
      entity_id: ngoA.id,
      metadata: { initial: true },
    })
    .select()
    .single();

  const { error: scenIErr } = await admin
    .from("audit_logs")
    .update({ action: "TAMPERED_ACTION" })
    .eq("id", legitimateAudit.id);
  check(
    15,
    "Scenario I: UPDATE on audit_logs is rejected by database trigger (strictly immutable)",
    Boolean(scenIErr) && scenIErr.message.includes("immutable"),
    scenIErr?.message,
  );

  // SCENARIO J: Client attempts to DELETE an audit record (Immutability trigger block)
  const { error: scenJErr } = await admin
    .from("audit_logs")
    .delete()
    .eq("id", legitimateAudit.id);
  check(
    16,
    "Scenario J: DELETE on audit_logs is rejected by database trigger (strictly immutable)",
    Boolean(scenJErr) && scenJErr.message.includes("immutable"),
    scenJErr?.message,
  );

  // =========================================================================
  // PART 3: 0-or-1 NGO Membership Invariant Enforcement
  // =========================================================================
  console.log("\n>> Part 3: 0-or-1 NGO Membership Invariant Enforcement");

  // Attempt to add NGO A Admin to NGO B (violates unique constraint on ngo_members(user_id))
  const { error: secondNgoErr } = await admin.from("ngo_members").insert({
    ngo_id: ngoB.id,
    user_id: ngoAAdminUser.id,
    role: "NGO_MEMBER",
  });
  check(
    17,
    "0-or-1 NGO Membership: Database unique constraint blocks user from joining 2nd NGO",
    Boolean(secondNgoErr) &&
      (secondNgoErr.message.includes("unique") ||
        secondNgoErr.message.includes("duplicate") ||
        secondNgoErr.message.includes("ngo_members_user_id_key")),
    secondNgoErr?.message,
  );

  // Attempt to accept invitation to NGO B while already in NGO A via RPC
  const inviteToken = crypto.randomBytes(32).toString("hex");
  await admin.from("ngo_invitations").insert({
    ngo_id: ngoB.id,
    email: ngoAAdminEmail,
    role: "NGO_MEMBER",
    token: inviteToken,
    status: "PENDING",
    invited_by: ngoBAdminUser.id,
    expires_at: new Date(Date.now() + 86400000).toISOString(),
  });

  const { error: rpcSecondNgoErr } = await admin.rpc("accept_ngo_invitation", {
    p_token: inviteToken,
    p_user_id: ngoAAdminUser.id,
  });
  check(
    18,
    "0-or-1 NGO Membership: accept_ngo_invitation RPC rejects multi-NGO membership",
    Boolean(rpcSecondNgoErr),
    rpcSecondNgoErr?.message,
  );

  // =========================================================================
  // CLEANUP: Deterministic Test Teardown
  // =========================================================================
  console.log("\n--- Cleaning Up Hardening Test Entities ---");
  if (createdNgoIds.length) {
    await admin.from("ngos").delete().in("id", createdNgoIds);
  }
  for (const id of createdUserIds) {
    await admin.auth.admin.deleteUser(id);
  }
  console.log("Cleanup completed.");

  console.log(
    failures === 0
      ? "\n>>> ALL 18 HARDENING & SECURITY TESTS PASSED (100%)! <<<"
      : `\n>>> ${failures} TEST(S) FAILED <<<`,
  );
  process.exit(failures === 0 ? 0 : 1);
}

main().catch(async (e) => {
  console.error(`Verification crashed: ${e.message}`);
  if (createdNgoIds.length) {
    await admin
      .from("ngos")
      .delete()
      .in("id", createdNgoIds)
      .catch(() => {});
  }
  for (const id of createdUserIds) {
    await admin.auth.admin.deleteUser(id).catch(() => {});
  }
  process.exit(1);
});
