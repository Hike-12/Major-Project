#!/usr/bin/env node
// Promotes an existing user to Platform Admin.
//
// Platform admins are never created through public signup; this is the
// trusted, server-side provisioning path. It uses the service-role key, which
// the prevent_role_escalation trigger accepts. Any existing NGO membership is
// removed so the invariant "platform admins never own an NGO" holds.
//
// Usage: node scripts/create-platform-admin.mjs --email user@example.com [--name "Full Name"]
//        node scripts/create-platform-admin.mjs --id <user-uuid>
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

function arg(name) {
  const idx = process.argv.indexOf(`--${name}`);
  if (idx !== -1 && process.argv[idx + 1] && !process.argv[idx + 1].startsWith("--")) {
    return process.argv[idx + 1];
  }
  const a = process.argv.find((x) => x.startsWith(`--${name}=`));
  return a ? a.slice(`--${name}=`.length) : null;
}

async function main() {
  const env = loadEnv();
  const url = env.NEXT_PUBLIC_SUPABASE_URL;
  const secretKey = env.SUPABASE_SECRET_KEY;
  if (!url || !secretKey) {
    console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY in .env");
    process.exit(1);
  }

  const email = arg("email");
  const id = arg("id");
  const name = arg("name");
  if (!email && !id) {
    console.error("Provide --email <email> or --id <uuid>");
    process.exit(1);
  }

  const admin = createClient(url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  let user;
  if (id) {
    const { data, error } = await admin.auth.admin.getUserById(id);
    if (error) throw new Error(`getUserById failed: ${error.message}`);
    user = data.user;
  } else {
    const { data, error } = await admin.auth.admin.listUsers({
      page: 1,
      perPage: 1000,
    });
    if (error) throw new Error(`listUsers failed: ${error.message}`);
    user = data.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
    if (!user) throw new Error(`No user found with email ${email}`);
  }

  const { data: profile, error: profileErr } = await admin
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();
  if (profileErr || !profile) {
    throw new Error(`Profile not found for ${user.email ?? user.id}`);
  }
  if (profile.role === "PLATFORM_ADMIN") {
    console.log(`Already platform admin: ${user.email ?? user.id}`);
    return;
  }

  const update = { role: "PLATFORM_ADMIN" };
  if (name) update.full_name = name;

  const { error: updateErr } = await admin
    .from("profiles")
    .update(update)
    .eq("id", user.id);
  if (updateErr) throw new Error(`Role update failed: ${updateErr.message}`);

  const { data: membership } = await admin
    .from("ngo_members")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();
  if (membership) {
    const { error: delErr } = await admin
      .from("ngo_members")
      .delete()
      .eq("user_id", user.id);
    if (delErr) throw new Error(`Membership cleanup failed: ${delErr.message}`);
    console.log(`Removed NGO membership (ngo ${membership.ngo_id}).`);
  }

  console.log(`Promoted ${user.email ?? user.id} to PLATFORM_ADMIN.`);
}

main().catch((e) => {
  console.error(`Failed: ${e.message}`);
  process.exit(1);
});
