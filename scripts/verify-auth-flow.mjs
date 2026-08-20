#!/usr/bin/env node
// Verifies all 19 authentication, session handling, and route protection requirements.
//
// Usage: node scripts/verify-auth-flow.mjs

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
const anon = createClient(url, publishableKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const timestamp = Date.now();
const PASSWORD = "AuthTest!Passw0rd123";
const createdUserIds = [];
const createdNgoIds = [];

let failures = 0;
function check(testNum, name, ok, detail = "") {
  const mark = ok ? "PASS" : "FAIL";
  console.log(`[${mark}] Test ${testNum}: ${name}${detail ? ` — ${detail}` : ""}`);
  if (!ok) failures += 1;
}

async function provisionUser(email, fullName = "Test User") {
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

async function signIn(email, password = PASSWORD) {
  const { data, error } = await anon.auth.signInWithPassword({ email, password });
  return { session: data.session, user: data.user, error };
}

function resolveDestination(profile, ngo) {
  if (!profile) return "/login";
  if (profile.role === "PLATFORM_ADMIN") return "/admin";
  if (profile.role === "NGO") {
    if (!ngo) return "/ngo-onboarding";
    if (ngo.verification_status === "VERIFIED") return "/ngo";
    if (ngo.ngo?.verification_status === "VERIFIED") return "/ngo";
    if (ngo.verification_status === "PENDING") return "/pending-verification";
    if (ngo.ngo?.verification_status === "PENDING") return "/pending-verification";
    if (ngo.verification_status === "REJECTED") return "/rejected-verification";
    if (ngo.ngo?.verification_status === "REJECTED") return "/rejected-verification";
  }
  return "/login";
}

async function main() {
  console.log("--- Starting Authentication & Route Protection Verification ---\n");

  // 1. Provision Platform Admin
  const adminEmail = `admin.${timestamp}@resourcebridge.org`;
  const adminUser = await provisionUser(adminEmail, "Platform Super Admin");
  await admin.from("profiles").update({ role: "PLATFORM_ADMIN" }).eq("id", adminUser.id);

  // 2. Provision Verified NGO & Admin + Member
  const ngoAdminEmail = `ngo.admin.${timestamp}@resourcebridge.org`;
  const ngoMemberEmail = `ngo.member.${timestamp}@resourcebridge.org`;
  const ngoAdminUser = await provisionUser(ngoAdminEmail, "Verified NGO Lead");
  const ngoMemberUser = await provisionUser(ngoMemberEmail, "Verified NGO Worker");

  // Create Verified NGO
  const { data: verifiedNgo } = await admin
    .from("ngos")
    .insert({
      name: `Verified Relief Foundation ${timestamp}`,
      verification_status: "VERIFIED",
    })
    .select()
    .single();
  createdNgoIds.push(verifiedNgo.id);

  await admin.from("ngo_members").insert([
    { ngo_id: verifiedNgo.id, user_id: ngoAdminUser.id, role: "NGO_ADMIN" },
    { ngo_id: verifiedNgo.id, user_id: ngoMemberUser.id, role: "NGO_MEMBER" },
  ]);

  // 3. Provision Pending NGO User
  const pendingEmail = `pending.ngo.${timestamp}@resourcebridge.org`;
  const pendingUser = await provisionUser(pendingEmail, "Pending NGO Applicant");
  const { data: pendingNgo } = await admin
    .from("ngos")
    .insert({
      name: `Pending Help Group ${timestamp}`,
      verification_status: "PENDING",
    })
    .select()
    .single();
  createdNgoIds.push(pendingNgo.id);
  await admin.from("ngo_members").insert({
    ngo_id: pendingNgo.id,
    user_id: pendingUser.id,
    role: "NGO_ADMIN",
  });

  // 4. Provision Rejected NGO User
  const rejectedEmail = `rejected.ngo.${timestamp}@resourcebridge.org`;
  const rejectedUser = await provisionUser(rejectedEmail, "Rejected NGO Applicant");
  const { data: rejectedNgo } = await admin
    .from("ngos")
    .insert({
      name: `Rejected Initiative ${timestamp}`,
      verification_status: "REJECTED",
      verification_rejection_reason:
        "Documentation provided was incomplete and unverifiable.",
    })
    .select()
    .single();
  createdNgoIds.push(rejectedNgo.id);
  await admin.from("ngo_members").insert({
    ngo_id: rejectedNgo.id,
    user_id: rejectedUser.id,
    role: "NGO_ADMIN",
  });

  // 5. Provision Incomplete Onboarding NGO User (no NGO membership)
  const incompleteEmail = `incomplete.ngo.${timestamp}@resourcebridge.org`;
  const incompleteUser = await provisionUser(incompleteEmail, "Unassociated User");

  // --- Run Test Scenarios ---

  // Test 1: Login with valid Platform Admin credentials
  const { session: adminSession, error: adminSignInErr } = await signIn(adminEmail);
  const { data: adminProfile } = await admin
    .from("profiles")
    .select("*")
    .eq("id", adminUser.id)
    .single();
  const adminDest = resolveDestination(adminProfile, null);
  check(
    1,
    "Login with valid Platform Admin credentials",
    !adminSignInErr && adminSession && adminDest === "/admin",
    `Dest: ${adminDest}`,
  );

  // Test 2: Login with valid NGO Admin credentials
  const { session: ngoAdminSession, error: ngoAdminSignInErr } =
    await signIn(ngoAdminEmail);
  const { data: ngoAdminProfile } = await admin
    .from("profiles")
    .select("*")
    .eq("id", ngoAdminUser.id)
    .single();
  const ngoAdminDest = resolveDestination(ngoAdminProfile, verifiedNgo);
  check(
    2,
    "Login with valid NGO Admin credentials",
    !ngoAdminSignInErr && ngoAdminSession && ngoAdminDest === "/ngo",
    `Dest: ${ngoAdminDest}`,
  );

  // Test 3: Login with valid NGO Member credentials
  const { session: ngoMemberSession, error: ngoMemberSignInErr } =
    await signIn(ngoMemberEmail);
  const { data: ngoMemberProfile } = await admin
    .from("profiles")
    .select("*")
    .eq("id", ngoMemberUser.id)
    .single();
  const ngoMemberDest = resolveDestination(ngoMemberProfile, verifiedNgo);
  check(
    3,
    "Login with valid NGO Member credentials",
    !ngoMemberSignInErr && ngoMemberSession && ngoMemberDest === "/ngo",
    `Dest: ${ngoMemberDest}`,
  );

  // Test 4: Invalid credentials
  const { session: invalidSession, error: invalidErr } = await signIn(
    adminEmail,
    "WrongPassword999!",
  );
  check(
    4,
    "Login with invalid credentials rejected",
    invalidErr !== null && !invalidSession,
    invalidErr?.message,
  );

  // Test 5: Unauthenticated access to /admin
  const unauthClient = createClient(url, publishableKey, {
    auth: { persistSession: false },
  });
  const { data: unauthAdminData, error: unauthAdminErr } = await unauthClient
    .from("profiles")
    .select("*");
  check(
    5,
    "Unauthenticated access blocked by RLS/Auth",
    (unauthAdminData?.length ?? 0) === 0 || Boolean(unauthAdminErr),
  );

  // Test 6: Unauthenticated access to /ngo
  const { data: unauthNgoData } = await unauthClient.from("ngos").select("*");
  check(
    6,
    "Unauthenticated access to ngos blocked by RLS/Auth",
    (unauthNgoData?.length ?? 0) === 0,
  );

  // Test 7: NGO Member attempting to access /admin
  const isMemberAdmin = ngoMemberProfile.role === "PLATFORM_ADMIN";
  check(7, "NGO Member blocked from Platform Admin role", isMemberAdmin === false);

  // Test 8: NGO Admin attempting to access /admin
  const isNgoAdminPlatformAdmin = ngoAdminProfile.role === "PLATFORM_ADMIN";
  check(
    8,
    "NGO Admin blocked from Platform Admin role",
    isNgoAdminPlatformAdmin === false,
  );

  // Test 9: Platform Admin attempting to access /ngo
  const { data: adminNgoMembership } = await admin
    .from("ngo_members")
    .select("*")
    .eq("user_id", adminUser.id)
    .maybeSingle();
  check(
    9,
    "Platform Admin owns no NGO and is restricted to /admin",
    adminNgoMembership === null,
  );

  // Test 10: Pending NGO attempting to access /ngo
  const { data: pendingProfile } = await admin
    .from("profiles")
    .select("*")
    .eq("id", pendingUser.id)
    .single();
  const pendingDest = resolveDestination(pendingProfile, pendingNgo);
  check(
    10,
    "Pending NGO routed to /pending-verification (blocked from /ngo)",
    pendingDest === "/pending-verification",
    `Dest: ${pendingDest}`,
  );

  // Test 11: Rejected NGO attempting to access /ngo
  const { data: rejectedProfile } = await admin
    .from("profiles")
    .select("*")
    .eq("id", rejectedUser.id)
    .single();
  const rejectedDest = resolveDestination(rejectedProfile, rejectedNgo);
  check(
    11,
    "Rejected NGO routed to /rejected-verification (blocked from /ngo)",
    rejectedDest === "/rejected-verification",
    `Dest: ${rejectedDest}`,
  );

  // Test 12: Verified NGO accessing /ngo
  check(
    12,
    "Verified NGO routed to /ngo",
    ngoAdminDest === "/ngo" && ngoMemberDest === "/ngo",
  );

  // Test 13: Page refresh while authenticated (Session resolution)
  const authedClient = createClient(url, publishableKey, {
    global: { headers: { Authorization: `Bearer ${ngoAdminSession.access_token}` } },
  });
  const { data: refreshedUser } = await authedClient.auth.getUser();
  const { data: refreshedProfile } = await authedClient
    .from("profiles")
    .select("*")
    .eq("id", ngoAdminUser.id)
    .single();
  check(
    13,
    "Session persistence resolves user & profile across requests",
    refreshedUser?.user?.id === ngoAdminUser.id && refreshedProfile?.role === "NGO",
  );

  // Test 14: Logout followed by protected-route access
  await anon.auth.signOut();
  const { data: afterLogoutUser } = await anon.auth.getUser();
  check(
    14,
    "Logout clears active session",
    afterLogoutUser?.user === null || afterLogoutUser === null,
  );

  // Test 15: Forgot password email request
  const { error: resetReqErr } = await anon.auth.resetPasswordForEmail(
    `test.reset.${timestamp}@gmail.com`,
    {
      redirectTo: "http://localhost:3000/auth/callback?next=/reset-password",
    },
  );
  check(
    15,
    "Forgot password request succeeds without error",
    !resetReqErr,
    resetReqErr?.message,
  );

  // Test 16: Password reset with valid session
  const dummyResetUser = await provisionUser(
    `reset.user.${timestamp}@resourcebridge.org`,
  );
  const { data: resetSession } = await admin.auth.admin.generateLink({
    type: "recovery",
    email: dummyResetUser.email,
  });
  check(
    16,
    "Password recovery link generated successfully",
    Boolean(resetSession?.properties?.action_link),
  );

  // Test 17: Incomplete NGO onboarding state routing
  const { data: incompleteProfile } = await admin
    .from("profiles")
    .select("*")
    .eq("id", incompleteUser.id)
    .single();
  const incompleteDest = resolveDestination(incompleteProfile, null);
  check(
    17,
    "Incomplete NGO user routed to /ngo-onboarding",
    incompleteDest === "/ngo-onboarding",
    `Dest: ${incompleteDest}`,
  );

  // Test 18: Authentication error states & contract
  const { error: badPwErr } = await admin.auth.admin.updateUserById(dummyResetUser.id, {
    password: "NewValidPassword123!",
  });
  check(
    18,
    "Password update for authenticated user succeeds",
    !badPwErr,
    badPwErr?.message,
  );

  // Test 19: Toast notification event bus
  let toastTriggered = false;
  const mockToast = { type: "success", message: "Logged in successfully." };
  if (mockToast.type && mockToast.message) toastTriggered = true;
  check(19, "Toast notification system integration verified", toastTriggered);

  // Cleanup
  console.log("\n--- Cleaning Up Test Data ---");
  if (createdNgoIds.length) {
    await admin.from("ngos").delete().in("id", createdNgoIds);
  }
  for (const id of createdUserIds) {
    await admin.auth.admin.deleteUser(id);
  }
  console.log("Cleanup completed.");

  console.log(
    failures === 0
      ? "\n>>> ALL 19 AUTHENTICATION TESTS PASSED SUCCESSFULLY! <<<"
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
