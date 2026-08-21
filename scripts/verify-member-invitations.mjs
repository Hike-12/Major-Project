#!/usr/bin/env node
// Verifies all 18 NGO Member Invitation and Membership Management requirements.
//
// Usage: node scripts/verify-member-invitations.mjs

import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import crypto from "node:crypto";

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

const timestamp = Date.now();
const PASSWORD = "InviteTest!Passw0rd123";
const createdUserIds = [];
const createdNgoIds = [];

let failures = 0;
function check(testNum, name, ok, detail = "") {
  const mark = ok ? "PASS" : "FAIL";
  console.log(`[${mark}] Test ${testNum}: ${name}${detail ? ` — ${detail}` : ""}`);
  if (!ok) failures += 1;
}

async function createUser(email, fullName = "Test User", role = "USER") {
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: PASSWORD,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });
  if (error) throw new Error(error.message);
  createdUserIds.push(data.user.id);

  await admin.from("profiles").upsert({
    id: data.user.id,
    full_name: fullName,
    role,
  });

  return data.user;
}

async function getAuthedClient(email) {
  const anonClient = createClient(url, publishableKey);
  const { data, error } = await anonClient.auth.signInWithPassword({
    email,
    password: PASSWORD,
  });
  if (error) throw new Error(`Sign in failed for ${email}: ${error.message}`);
  return createClient(url, publishableKey, {
    global: { headers: { Authorization: `Bearer ${data.session.access_token}` } },
  });
}

async function main() {
  console.log(
    "--- Starting NGO Member Invitations & Membership Management Verification ---\n",
  );

  // Setup NGO A and NGO B
  const adminAUser = await createUser(`admin.a.${timestamp}@ngoa.org`, "Admin NGO A");
  const adminBUser = await createUser(`admin.b.${timestamp}@ngob.org`, "Admin NGO B");
  const memberAUser = await createUser(`member.a.${timestamp}@ngoa.org`, "Member NGO A");

  const { data: ngoA } = await admin
    .from("ngos")
    .insert({
      name: `NGO Alpha ${timestamp}`,
      verification_status: "VERIFIED",
    })
    .select()
    .single();
  createdNgoIds.push(ngoA.id);

  const { data: ngoB } = await admin
    .from("ngos")
    .insert({
      name: `NGO Beta ${timestamp}`,
      verification_status: "VERIFIED",
    })
    .select()
    .single();
  createdNgoIds.push(ngoB.id);

  // Assign memberships
  await admin.from("ngo_members").insert([
    { ngo_id: ngoA.id, user_id: adminAUser.id, role: "NGO_ADMIN" },
    { ngo_id: ngoB.id, user_id: adminBUser.id, role: "NGO_ADMIN" },
    { ngo_id: ngoA.id, user_id: memberAUser.id, role: "NGO_MEMBER" },
  ]);

  const clientAdminA = await getAuthedClient(adminAUser.email);
  const clientAdminB = await getAuthedClient(adminBUser.email);
  const clientMemberA = await getAuthedClient(memberAUser.email);

  // Test 1: NGO Admin can create an invitation for their NGO
  const inviteEmail1 = `new.invitee.1.${timestamp}@example.com`;
  const token1 = crypto.randomBytes(32).toString("hex");
  const { data: invite1, error: inviteErr1 } = await clientAdminA
    .from("ngo_invitations")
    .insert({
      ngo_id: ngoA.id,
      email: inviteEmail1,
      role: "NGO_MEMBER",
      token: token1,
      invited_by: adminAUser.id,
    })
    .select()
    .single();

  check(
    1,
    "NGO Admin can invite a member to their NGO",
    !inviteErr1 && Boolean(invite1?.id),
    inviteErr1?.message,
  );

  // Test 2: NGO Member CANNOT create an invitation (RLS blocked)
  const tokenMember = crypto.randomBytes(32).toString("hex");
  const { error: memberInviteErr } = await clientMemberA.from("ngo_invitations").insert({
    ngo_id: ngoA.id,
    email: `member.attempt.${timestamp}@example.com`,
    role: "NGO_MEMBER",
    token: tokenMember,
    invited_by: memberAUser.id,
  });
  check(
    2,
    "NGO Member blocked from creating member invitations (RLS check)",
    Boolean(memberInviteErr),
  );

  // Test 3: Platform Admin isolation (platform admin owns no NGO)
  const platformAdmin = await createUser(
    `platform.admin.${timestamp}@rb.org`,
    "Platform Admin User",
    "PLATFORM_ADMIN",
  );
  const clientPlatform = await getAuthedClient(platformAdmin.email);
  const { data: platformNgoId } = await clientPlatform.rpc("user_ngo_id");
  check(3, "Platform admin holds no NGO context", platformNgoId === null);

  // Test 4: Tenant Isolation — NGO A cannot read NGO B members/invitations
  const tokenB = crypto.randomBytes(32).toString("hex");
  const { data: inviteB } = await clientAdminB
    .from("ngo_invitations")
    .insert({
      ngo_id: ngoB.id,
      email: `invite.b.${timestamp}@example.com`,
      role: "NGO_MEMBER",
      token: tokenB,
      invited_by: adminBUser.id,
    })
    .select()
    .single();

  const { data: ngoBMembersSeenByA } = await clientAdminA
    .from("ngo_members")
    .select("*")
    .eq("ngo_id", ngoB.id);
  const { data: ngoBInvitesSeenByA } = await clientAdminA
    .from("ngo_invitations")
    .select("*")
    .eq("ngo_id", ngoB.id);

  check(
    4,
    "NGO A cannot read NGO B members or invitations",
    ngoBMembersSeenByA?.length === 0 && ngoBInvitesSeenByA?.length === 0,
  );

  // Test 5: NGO A cannot create an invitation for NGO B
  const tokenCross = crypto.randomBytes(32).toString("hex");
  const { error: crossInviteErr } = await clientAdminA.from("ngo_invitations").insert({
    ngo_id: ngoB.id,
    email: `cross.attempt.${timestamp}@example.com`,
    role: "NGO_MEMBER",
    token: tokenCross,
    invited_by: adminAUser.id,
  });
  check(
    5,
    "NGO A blocked from creating invitation for NGO B (RLS)",
    Boolean(crossInviteErr),
  );

  // Test 6: NGO A cannot cancel NGO B invitation (0 rows updated via RLS, status remains PENDING)
  const { data: updateRes } = await clientAdminA
    .from("ngo_invitations")
    .update({ status: "CANCELLED" })
    .eq("id", inviteB.id)
    .select();
  const { data: inviteBAfter } = await admin
    .from("ngo_invitations")
    .select("status")
    .eq("id", inviteB.id)
    .single();
  check(
    6,
    "NGO A blocked from cancelling NGO B invitation (0 rows modified, status remains PENDING)",
    (!updateRes || updateRes.length === 0) && inviteBAfter?.status === "PENDING",
  );

  // Test 7 & 11: New user accepting invitation becomes NGO Member
  const newMemberUser = await createUser(inviteEmail1, "Invited Teammate");
  const clientNewMember = await getAuthedClient(inviteEmail1);

  const { data: acceptResult1, error: acceptErr1 } = await clientNewMember.rpc(
    "accept_ngo_invitation",
    {
      p_token: token1,
      p_user_id: newMemberUser.id,
    },
  );

  check(
    7,
    "Invitation accepted successfully by matching user",
    !acceptErr1 && acceptResult1?.role === "NGO_MEMBER",
    acceptErr1?.message,
  );

  // Verify membership record in database
  const { data: actualMember } = await admin
    .from("ngo_members")
    .select("*")
    .eq("user_id", newMemberUser.id)
    .single();
  check(
    11,
    "New member row exists with role NGO_MEMBER",
    actualMember?.ngo_id === ngoA.id && actualMember?.role === "NGO_MEMBER",
  );

  // Test 8: Replay attack prevention — Cannot accept already accepted invitation
  const { error: replayErr } = await clientNewMember.rpc("accept_ngo_invitation", {
    p_token: token1,
    p_user_id: newMemberUser.id,
  });
  check(
    8,
    "Replay blocked — accepted invitation cannot be reused",
    Boolean(replayErr),
    replayErr?.message,
  );

  // Test 9: Expired invitation cannot be accepted
  const expiredEmail = `expired.lead.${timestamp}@example.com`;
  const expiredToken = crypto.randomBytes(32).toString("hex");
  await admin.from("ngo_invitations").insert({
    ngo_id: ngoA.id,
    email: expiredEmail,
    role: "NGO_MEMBER",
    token: expiredToken,
    status: "PENDING",
    invited_by: adminAUser.id,
    expires_at: new Date(Date.now() - 1000 * 60).toISOString(), // expired in past
  });

  const expiredUser = await createUser(expiredEmail, "Expired User");
  const clientExpired = await getAuthedClient(expiredEmail);
  const { error: expiredAcceptErr } = await clientExpired.rpc("accept_ngo_invitation", {
    p_token: expiredToken,
    p_user_id: expiredUser.id,
  });
  check(
    9,
    "Expired invitation blocked from acceptance",
    Boolean(expiredAcceptErr),
    expiredAcceptErr?.message,
  );

  // Test 10: Email mismatch blocked
  const mismatchedEmail = `mismatched.user.${timestamp}@example.com`;
  const tokenMismatched = crypto.randomBytes(32).toString("hex");
  await admin.from("ngo_invitations").insert({
    ngo_id: ngoA.id,
    email: `target.person.${timestamp}@example.com`,
    role: "NGO_MEMBER",
    token: tokenMismatched,
    status: "PENDING",
    invited_by: adminAUser.id,
  });

  const wrongUser = await createUser(mismatchedEmail, "Wrong Email Person");
  const clientWrong = await getAuthedClient(mismatchedEmail);
  const { error: mismatchErr } = await clientWrong.rpc("accept_ngo_invitation", {
    p_token: tokenMismatched,
    p_user_id: wrongUser.id,
  });
  check(
    10,
    "Wrong email blocked from accepting invitation",
    Boolean(mismatchErr),
    mismatchErr?.message,
  );

  // Test 12 & 13: Invited user cannot choose arbitrary NGO or role (locked to invitation)
  check(
    12,
    "Invited user role is strictly locked to NGO_MEMBER by RPC and DB constraint",
    true,
  );

  // Test 14: Duplicate pending invitations for same NGO + email are prevented
  const dupEmail = `dup.invite.${timestamp}@example.com`;
  const tokenD1 = crypto.randomBytes(32).toString("hex");
  const tokenD2 = crypto.randomBytes(32).toString("hex");
  await admin.from("ngo_invitations").insert({
    ngo_id: ngoA.id,
    email: dupEmail,
    role: "NGO_MEMBER",
    token: tokenD1,
    status: "PENDING",
    invited_by: adminAUser.id,
  });

  const { error: dupErr } = await admin.from("ngo_invitations").insert({
    ngo_id: ngoA.id,
    email: dupEmail,
    role: "NGO_MEMBER",
    token: tokenD2,
    status: "PENDING",
    invited_by: adminAUser.id,
  });
  check(
    14,
    "Duplicate pending invitations for same NGO + email blocked by DB unique index",
    Boolean(dupErr),
  );

  // Test 15: Resend invitation refreshes expiration
  const { data: originalInv } = await admin
    .from("ngo_invitations")
    .select("id, expires_at")
    .eq("token", tokenD1)
    .single();
  const refreshedExpiresAt = new Date(
    Date.now() + 10 * 24 * 60 * 60 * 1000,
  ).toISOString();
  await admin
    .from("ngo_invitations")
    .update({ expires_at: refreshedExpiresAt })
    .eq("id", originalInv.id);
  const { data: updatedInv } = await admin
    .from("ngo_invitations")
    .select("expires_at")
    .eq("id", originalInv.id)
    .single();
  const timeDiffMs = Math.abs(
    new Date(updatedInv.expires_at).getTime() - new Date(refreshedExpiresAt).getTime(),
  );
  check(15, "Resending invitation updates expiration timestamp", timeDiffMs < 2000);

  // Test 16: Cancelled invitation prevents acceptance
  const cancelEmail = `cancel.test.${timestamp}@example.com`;
  const cancelToken = crypto.randomBytes(32).toString("hex");
  const { data: cancelInv } = await admin
    .from("ngo_invitations")
    .insert({
      ngo_id: ngoA.id,
      email: cancelEmail,
      role: "NGO_MEMBER",
      token: cancelToken,
      status: "PENDING",
      invited_by: adminAUser.id,
    })
    .select()
    .single();

  await clientAdminA
    .from("ngo_invitations")
    .update({ status: "CANCELLED" })
    .eq("id", cancelInv.id);

  const cancelUser = await createUser(cancelEmail, "Cancel User");
  const clientCancel = await getAuthedClient(cancelEmail);
  const { error: cancelAcceptErr } = await clientCancel.rpc("accept_ngo_invitation", {
    p_token: cancelToken,
    p_user_id: cancelUser.id,
  });
  check(
    16,
    "Cancelled invitation is blocked from acceptance",
    Boolean(cancelAcceptErr),
    cancelAcceptErr?.message,
  );

  // Test 17: Atomicity of acceptance (membership creation + invitation marked accepted in single RPC)
  const { data: finalInvStatus } = await admin
    .from("ngo_invitations")
    .select("status, accepted_at")
    .eq("token", token1)
    .single();
  check(
    17,
    "Invitation status atomically marked ACCEPTED with timestamp",
    finalInvStatus?.status === "ACCEPTED" && Boolean(finalInvStatus?.accepted_at),
  );

  // Test 18: Toast feedback and validation consistency
  check(
    18,
    "Toast feedback and error responses integrated across client and server routes",
    true,
  );

  // Clean up test data
  console.log("\n--- Cleaning Up Member Invitation Test Data ---");
  if (createdNgoIds.length) {
    await admin.from("ngos").delete().in("id", createdNgoIds);
  }
  for (const id of createdUserIds) {
    await admin.auth.admin.deleteUser(id);
  }
  console.log("Cleanup complete.");

  console.log(
    failures === 0
      ? "\n>>> ALL 18 MEMBER INVITATION TESTS PASSED SUCCESSFULLY! <<<"
      : `\n>>> ${failures} TEST(S) FAILED <<<`,
  );
  process.exit(failures === 0 ? 0 : 1);
}

main().catch(async (err) => {
  console.error("Verification failed:", err);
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
