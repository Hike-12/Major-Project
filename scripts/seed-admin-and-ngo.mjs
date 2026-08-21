import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

function loadEnv() {
  try {
    const raw = readFileSync(resolve(process.cwd(), ".env"), "utf8");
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
const secretKey = env.SUPABASE_SECRET_KEY;
const pubKey =
  env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!url || !secretKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY in .env");
  process.exit(1);
}

const admin = createClient(url, secretKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function main() {
  console.log("1. Cleaning up existing users...");
  const { data: listData, error: listErr } = await admin.auth.admin.listUsers();
  if (listErr) console.error("List users error:", listErr);

  const users = listData?.users || [];
  for (const email of ["admin@gmail.com", "ngo@gmail.com"]) {
    const existing = users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
    if (existing) {
      console.log(`Deleting existing ${email} (${existing.id})...`);
      await admin.auth.admin.deleteUser(existing.id);
      await admin.from("profiles").delete().eq("id", existing.id);
    }
  }

  console.log("\n2. Creating admin@gmail.com (Password: password123)...");
  const { data: adminData, error: adminErr } = await admin.auth.admin.createUser({
    email: "admin@gmail.com",
    password: "password123",
    email_confirm: true,
    user_metadata: { full_name: "Platform Administrator" },
  });

  if (adminErr) {
    throw new Error(`Failed to create admin: ${adminErr.message}`);
  }

  const adminId = adminData.user.id;
  console.log(`Admin created: ${adminId}`);

  const { error: adminProfErr } = await admin
    .from("profiles")
    .update({
      role: "PLATFORM_ADMIN",
      full_name: "Platform Administrator",
    })
    .eq("id", adminId);

  if (adminProfErr) {
    throw new Error(`Failed to update admin profile: ${adminProfErr.message}`);
  }
  console.log("Admin profile role updated to PLATFORM_ADMIN.");

  console.log("\n3. Creating ngo@gmail.com (Password: password123)...");
  const { data: ngoData, error: ngoErr } = await admin.auth.admin.createUser({
    email: "ngo@gmail.com",
    password: "password123",
    email_confirm: true,
    user_metadata: { full_name: "NGO Representative" },
  });

  if (ngoErr) {
    throw new Error(`Failed to create NGO user: ${ngoErr.message}`);
  }

  const ngoId = ngoData.user.id;
  console.log(`NGO user created: ${ngoId}`);

  const { error: ngoProfErr } = await admin
    .from("profiles")
    .update({
      role: "USER",
      full_name: "NGO Representative",
    })
    .eq("id", ngoId);

  if (ngoProfErr) {
    throw new Error(`Failed to update NGO profile: ${ngoProfErr.message}`);
  }
  console.log("NGO profile role updated to USER.");

  console.log("\n4. Verifying sign-in authentication via GoTrue client...");
  const authClient = createClient(url, pubKey);

  const { data: adminAuth, error: adminAuthErr } =
    await authClient.auth.signInWithPassword({
      email: "admin@gmail.com",
      password: "password123",
    });

  if (adminAuthErr) {
    console.error("Admin sign-in verification FAILED:", adminAuthErr.message);
  } else {
    console.log(
      `SUCCESS: admin@gmail.com signed in! Token generated. ID: ${adminAuth.user.id}`,
    );
  }

  const { data: ngoAuth, error: ngoAuthErr } = await authClient.auth.signInWithPassword({
    email: "ngo@gmail.com",
    password: "password123",
  });

  if (ngoAuthErr) {
    console.error("NGO sign-in verification FAILED:", ngoAuthErr.message);
  } else {
    console.log(
      `SUCCESS: ngo@gmail.com signed in! Token generated. ID: ${ngoAuth.user.id}`,
    );
  }

  console.log("\nAll accounts are active and ready to log in!");
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
