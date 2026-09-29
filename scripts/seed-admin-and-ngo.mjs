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
  console.log("1. Finding or creating users...");
  const { data: listData, error: listErr } = await admin.auth.admin.listUsers({
    page: 1,
    perPage: 1000,
  });
  if (listErr) console.error("List users error:", listErr);
  const users = listData?.users || [];

  let adminId;
  const existingAdmin = users.find((u) => u.email?.toLowerCase() === "admin@gmail.com");
  if (existingAdmin) {
    adminId = existingAdmin.id;
    console.log(`Admin user already exists (${adminId}). Resetting credentials...`);
    const { error: updateErr } = await admin.auth.admin.updateUserById(adminId, {
      password: "password123",
      user_metadata: { full_name: "Platform Administrator" },
    });
    if (updateErr)
      throw new Error(`Failed to update admin credentials: ${updateErr.message}`);
  } else {
    console.log("Creating admin@gmail.com...");
    const { data: adminData, error: adminErr } = await admin.auth.admin.createUser({
      email: "admin@gmail.com",
      password: "password123",
      email_confirm: true,
      user_metadata: { full_name: "Platform Administrator" },
    });
    if (adminErr) throw new Error(`Failed to create admin user: ${adminErr.message}`);
    adminId = adminData.user.id;
  }

  // Ensure profile is updated for admin
  const { error: adminProfErr } = await admin.from("profiles").upsert({
    id: adminId,
    role: "PLATFORM_ADMIN",
    full_name: "Platform Administrator",
  });
  if (adminProfErr)
    throw new Error(`Failed to upsert admin profile: ${adminProfErr.message}`);

  let ngoId;
  const existingNgoUser = users.find((u) => u.email?.toLowerCase() === "ngo@gmail.com");
  if (existingNgoUser) {
    ngoId = existingNgoUser.id;
    console.log(`NGO user already exists (${ngoId}). Resetting credentials...`);
    const { error: updateErr } = await admin.auth.admin.updateUserById(ngoId, {
      password: "password123",
      user_metadata: { full_name: "NGO Representative" },
    });
    if (updateErr)
      throw new Error(`Failed to update NGO credentials: ${updateErr.message}`);
  } else {
    console.log("Creating ngo@gmail.com...");
    const { data: ngoData, error: ngoErr } = await admin.auth.admin.createUser({
      email: "ngo@gmail.com",
      password: "password123",
      email_confirm: true,
      user_metadata: { full_name: "NGO Representative" },
    });
    if (ngoErr) throw new Error(`Failed to create NGO user: ${ngoErr.message}`);
    ngoId = ngoData.user.id;
  }

  // Ensure profile is updated for NGO user
  const { error: ngoProfErr } = await admin.from("profiles").upsert({
    id: ngoId,
    role: "USER",
    full_name: "NGO Representative",
  });
  if (ngoProfErr) throw new Error(`Failed to upsert NGO profile: ${ngoProfErr.message}`);

  let memberId;
  const existingMemberUser = users.find(
    (u) => u.email?.toLowerCase() === "member@gmail.com",
  );
  if (existingMemberUser) {
    memberId = existingMemberUser.id;
    console.log(`Member user already exists (${memberId}). Resetting credentials...`);
    const { error: updateErr } = await admin.auth.admin.updateUserById(memberId, {
      password: "password123",
      user_metadata: { full_name: "NGO Volunteer Member" },
    });
    if (updateErr)
      throw new Error(`Failed to update member credentials: ${updateErr.message}`);
  } else {
    console.log("Creating member@gmail.com...");
    const { data: memberData, error: memberErr } = await admin.auth.admin.createUser({
      email: "member@gmail.com",
      password: "password123",
      email_confirm: true,
      user_metadata: { full_name: "NGO Volunteer Member" },
    });
    if (memberErr) throw new Error(`Failed to create member user: ${memberErr.message}`);
    memberId = memberData.user.id;
  }

  // Ensure profile is updated for NGO member user
  const { error: memberProfErr } = await admin.from("profiles").upsert({
    id: memberId,
    role: "USER",
    full_name: "NGO Volunteer Member",
  });
  if (memberProfErr)
    throw new Error(`Failed to upsert member profile: ${memberProfErr.message}`);

  let volunteerId;
  const existingVolunteerUser = users.find(
    (u) => u.email?.toLowerCase() === "volunteer@gmail.com",
  );
  if (existingVolunteerUser) {
    volunteerId = existingVolunteerUser.id;
    console.log(
      `Volunteer user already exists (${volunteerId}). Resetting credentials...`,
    );
    const { error: updateErr } = await admin.auth.admin.updateUserById(volunteerId, {
      password: "password123",
      user_metadata: { full_name: "Community Volunteer" },
    });
    if (updateErr)
      throw new Error(`Failed to update volunteer credentials: ${updateErr.message}`);
  } else {
    console.log("Creating volunteer@gmail.com...");
    const { data: volunteerData, error: volunteerErr } =
      await admin.auth.admin.createUser({
        email: "volunteer@gmail.com",
        password: "password123",
        email_confirm: true,
        user_metadata: { full_name: "Community Volunteer" },
      });
    if (volunteerErr)
      throw new Error(`Failed to create volunteer user: ${volunteerErr.message}`);
    volunteerId = volunteerData.user.id;
  }

  // Ensure profile is updated for normal volunteer user (no NGO)
  const { error: volunteerProfErr } = await admin.from("profiles").upsert({
    id: volunteerId,
    role: "USER",
    full_name: "Community Volunteer",
  });
  if (volunteerProfErr)
    throw new Error(`Failed to upsert volunteer profile: ${volunteerProfErr.message}`);

  console.log("Cleaning up existing seeded NGO and memberships...");
  await admin
    .from("ngo_members")
    .delete()
    .in("user_id", [ngoId, memberId, adminId, volunteerId]);
  await admin.from("ngos").delete().eq("name", "Hope Relief Network");

  console.log("\n3.5 Creating seeded NGO and linking to ngo@gmail.com...");
  const { data: newNgo, error: createNgoErr } = await admin
    .from("ngos")
    .insert({
      name: "Hope Relief Network",
      description: "Seeded humanitarian relief NGO for local development and testing.",
      email: "contact@hoperelief.org",
      phone: "9876543210",
      address: "123 Hope Street, Mumbai, Maharashtra, India",
      verification_status: "VERIFIED",
    })
    .select()
    .single();

  if (createNgoErr) {
    throw new Error(`Failed to create seeded NGO: ${createNgoErr.message}`);
  }
  console.log(`Seeded NGO created: ${newNgo.id}`);

  const { error: linkErr } = await admin.from("ngo_members").insert({
    ngo_id: newNgo.id,
    user_id: ngoId,
    role: "NGO_ADMIN",
  });

  if (linkErr) {
    throw new Error(`Failed to link NGO admin: ${linkErr.message}`);
  }
  console.log("ngo@gmail.com successfully linked as NGO_ADMIN.");

  const { error: linkMemberErr } = await admin.from("ngo_members").insert({
    ngo_id: newNgo.id,
    user_id: memberId,
    role: "NGO_MEMBER",
  });

  if (linkMemberErr) {
    throw new Error(`Failed to link NGO member: ${linkMemberErr.message}`);
  }
  console.log("member@gmail.com successfully linked as NGO_MEMBER.");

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

  const { data: memberAuth, error: memberAuthErr } =
    await authClient.auth.signInWithPassword({
      email: "member@gmail.com",
      password: "password123",
    });

  if (memberAuthErr) {
    console.error("Member sign-in verification FAILED:", memberAuthErr.message);
  } else {
    console.log(
      `SUCCESS: member@gmail.com signed in! Token generated. ID: ${memberAuth.user.id}`,
    );
  }

  const { data: volunteerAuth, error: volunteerAuthErr } =
    await authClient.auth.signInWithPassword({
      email: "volunteer@gmail.com",
      password: "password123",
    });

  if (volunteerAuthErr) {
    console.error("Volunteer sign-in verification FAILED:", volunteerAuthErr.message);
  } else {
    console.log(
      `SUCCESS: volunteer@gmail.com signed in! Token generated. ID: ${volunteerAuth.user.id}`,
    );
  }

  console.log("\nAll accounts are active and ready to log in!");
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
