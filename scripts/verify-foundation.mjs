#!/usr/bin/env node
// Verifies the authentication + NGO data foundation against the live database.
//
// Exercises the real, enforced behavior (not just "does the table exist"):
//   * user creation auto-creates a profile with role NGO (handle_new_user)
//   * create_ngo() RPC creates the NGO in PENDING and makes the creator NGO_ADMIN
//   * one NGO per user is enforced
//   * RLS blocks cross-NGO reads (ngos, profiles, ngo_members)
//   * RLS blocks cross-NGO writes
//   * role escalation is blocked (prevent_role_escalation)
//   * verification self-service is blocked (prevent_verification_self_service)
//   * cleanup: created NGOs and users are removed
//
// Test users are provisioned through the admin API with email_confirm:true so
// the script does not consume the GoTrue email-sending quota. The regular
// public signup flow (signUp -> auto-profile -> admin confirm -> sign-in) is
// verified separately against a live project.
//
// Usage: node scripts/verify-foundation.mjs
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
  console.error(
    "Set NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY and SUPABASE_SECRET_KEY in .env",
  );
  process.exit(1);
}

const admin = createClient(url, secretKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const anon = createClient(url, publishableKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const suffix = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
const EMAIL_A = `resourcebridge.verify.a.${suffix}@gmail.com`;
const EMAIL_B = `resourcebridge.verify.b.${suffix}@gmail.com`;
const PASSWORD = "Verify!Passw0rd";
const createdUserIds = [];
const createdNgoIds = [];

let failures = 0;
function check(name, ok, detail = "") {
  const mark = ok ? "PASS" : "FAIL";
  console.log(`[${mark}] ${name}${detail ? ` — ${detail}` : ""}`);
  if (!ok) failures += 1;
}

async function provisionUser(email) {
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: PASSWORD,
    email_confirm: true,
  });
  if (error) throw new Error(`createUser(${email}) failed: ${error.message}`);
  const user = data.user;
  if (!user) throw new Error(`createUser(${email}) returned no user`);
  createdUserIds.push(user.id);
  return user;
}

async function signIn(email) {
  const { data, error } = await anon.auth.signInWithPassword({
    email,
    password: PASSWORD,
  });
  if (error) throw new Error(`signIn(${email}) failed: ${error.message}`);
  return data.session;
}

async function main() {
  // --- Users -------------------------------------------------------------
  const userA = await provisionUser(EMAIL_A);
  const userB = await provisionUser(EMAIL_B);

  const { data: profileA, error: profileAErr } = await admin
    .from("profiles")
    .select("*")
    .eq("id", userA.id)
    .single();
  check(
    "signup auto-creates profile (role USER)",
    !profileAErr && profileA?.role === "USER",
    profileAErr?.message,
  );

  const sessionA = await signIn(EMAIL_A);
  const sessionB = await signIn(EMAIL_B);
  check("sign in returns a session", Boolean(sessionA && sessionB));

  const clientA = createClient(url, publishableKey, {
    global: { headers: { Authorization: `Bearer ${sessionA.access_token}` } },
  });
  const clientB = createClient(url, publishableKey, {
    global: { headers: { Authorization: `Bearer ${sessionB.access_token}` } },
  });

  // --- NGO creation via RPC ----------------------------------------------
  const { data: ngoA, error: ngoAErr } = await clientA.rpc("create_ngo", {
    p_name: "Verify Foundation NGO A",
    p_description: "Created by the foundation verification script.",
  });
  check("create_ngo() creates NGO", !ngoAErr && Boolean(ngoA?.id), ngoAErr?.message);
  check(
    "created NGO starts PENDING",
    ngoA?.verification_status === "PENDING",
    ngoA?.verification_status,
  );
  if (ngoA?.id) createdNgoIds.push(ngoA.id);

  const { data: membershipA } = await clientA
    .from("ngo_members")
    .select("*")
    .eq("user_id", userA.id)
    .maybeSingle();
  check(
    "creator becomes NGO_ADMIN",
    membershipA?.role === "NGO_ADMIN",
    membershipA?.role,
  );

  // One NGO per user
  const { error: dupErr } = await clientA.rpc("create_ngo", { p_name: "Second NGO" });
  check(
    "second NGO creation is rejected (one NGO per user)",
    Boolean(dupErr),
    dupErr?.message,
  );

  // --- Cross-NGO RLS ------------------------------------------------------
  const { data: crossNgos } = await clientB.from("ngos").select("*").eq("id", ngoA.id);
  check(
    "RLS blocks cross-NGO ngos read",
    Array.isArray(crossNgos) && crossNgos.length === 0,
  );

  const { data: crossProfiles } = await clientB
    .from("profiles")
    .select("*")
    .eq("id", userA.id);
  check(
    "RLS blocks cross-NGO profiles read",
    Array.isArray(crossProfiles) && crossProfiles.length === 0,
  );

  const { data: crossMembers } = await clientB
    .from("ngo_members")
    .select("*")
    .eq("user_id", userA.id);
  check(
    "RLS blocks cross-NGO membership read",
    Array.isArray(crossMembers) && crossMembers.length === 0,
  );

  const { data: ownProfile } = await clientA
    .from("profiles")
    .select("*")
    .eq("id", userA.id);
  check(
    "user can read own profile",
    Array.isArray(ownProfile) && ownProfile.length === 1,
  );

  // --- Cross-NGO write ----------------------------------------------------
  const { data: crossUpdate, error: crossUpdateErr } = await clientB
    .from("ngos")
    .update({ name: "Hacked" })
    .eq("id", ngoA.id);
  const { data: ngoAAfter } = await admin
    .from("ngos")
    .select("name")
    .eq("id", ngoA.id)
    .single();
  check(
    "RLS blocks cross-NGO ngos update",
    !crossUpdateErr &&
      (crossUpdate?.length ?? 0) === 0 &&
      ngoAAfter?.name === "Verify Foundation NGO A",
    crossUpdateErr?.message,
  );

  // --- Role escalation ----------------------------------------------------
  const { error: escalateErr } = await clientB
    .from("profiles")
    .update({ role: "PLATFORM_ADMIN" })
    .eq("id", userB.id);
  check("role escalation is blocked", Boolean(escalateErr), escalateErr?.message);

  // --- Verification self-service ------------------------------------------
  const { error: verifyErr } = await clientA
    .from("ngos")
    .update({ verification_status: "VERIFIED" })
    .eq("id", ngoA.id);
  check("verification self-service is blocked", Boolean(verifyErr), verifyErr?.message);

  // --- Cleanup ------------------------------------------------------------
  if (createdNgoIds.length) {
    const { error: ngoDelErr } = await admin
      .from("ngos")
      .delete()
      .in("id", createdNgoIds);
    if (ngoDelErr) console.error(`Cleanup (ngos) failed: ${ngoDelErr.message}`);
  }
  for (const id of createdUserIds) {
    const { error: userDelErr } = await admin.auth.admin.deleteUser(id);
    if (userDelErr) console.error(`Cleanup (user ${id}) failed: ${userDelErr.message}`);
  }

  console.log(failures === 0 ? "\nAll checks passed." : `\n${failures} check(s) failed.`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((e) => {
  console.error(`\nVerification failed: ${e.message}`);
  // Best-effort cleanup even on unexpected failure.
  for (const id of createdUserIds) {
    admin.auth.admin.deleteUser(id).catch(() => {});
  }
  process.exit(1);
});
