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

if (!url || !secretKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY in .env");
  process.exit(1);
}

const admin = createClient(url, secretKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

// Bangalore approx coordinates
const BASE_LAT = 12.9716;
const BASE_LNG = 77.5946;

async function setup() {
  console.log("Setting up testing scenario...");

  // 1. Create NGO Admin
  const adminEmail = "assignment.admin@gmail.com";
  const { data: adminAuth, error: adminErr } = await admin.auth.admin.createUser({
    email: adminEmail,
    password: "password123",
    email_confirm: true,
    user_metadata: { full_name: "Test NGO Admin" },
  });
  if (adminErr && !adminErr.message.includes("already exists")) {
    console.error("Failed to create admin:", adminErr);
  }

  // Get admin ID
  const { data: adminUsers } = await admin.auth.admin.listUsers();
  const adminId = adminUsers.users.find((u) => u.email === adminEmail)?.id;

  // 2. Create NGO
  const { data: ngo, error: ngoErr } = await admin
    .from("ngos")
    .insert({
      name: "Assignment Test NGO",
      description: "NGO for testing assignments",
      verification_status: "VERIFIED",
      latitude: BASE_LAT,
      longitude: BASE_LNG,
    })
    .select()
    .single();

  if (ngoErr) console.error("NGO creation error:", ngoErr);
  const ngoId = ngo.id;
  console.log(`Created NGO: ${ngo.name} (${ngoId})`);

  // Add admin to NGO
  await admin.from("ngo_members").insert({
    ngo_id: ngoId,
    user_id: adminId,
    role: "NGO_ADMIN",
  });
  console.log("Added Admin to NGO.");

  // 3. Create 4 Members
  const memberEmails = [];
  for (let i = 1; i <= 4; i++) {
    const email = `assignment.member${i}@gmail.com`;
    memberEmails.push(email);

    // Auth user
    const { error: memErr } = await admin.auth.admin.createUser({
      email,
      password: "password123",
      email_confirm: true,
      user_metadata: { full_name: `Test Member ${i}` },
    });
    if (memErr && !memErr.message.includes("already exists")) {
      console.error(`Failed to create ${email}:`, memErr);
    }

    const { data: users } = await admin.auth.admin.listUsers();
    const memId = users.users.find((u) => u.email === email)?.id;

    // Volunteer Profile
    await admin.from("volunteer_profiles").insert({
      user_id: memId,
      full_name: `Test Member ${i}`,
      email: email,
      phone: `123456789${i}`,
      city: "Bangalore",
    });

    // NGO Member
    await admin.from("ngo_members").insert({
      ngo_id: ngoId,
      user_id: memId,
      role: "NGO_MEMBER",
    });

    // Availability
    await admin.from("member_availability").insert({
      user_id: memId,
      is_online: true,
    });

    console.log(`Added Member: ${email}`);
  }

  // 4. Create 4 Donations near the NGO and claim them
  const donorEmail = "assignment.donor@gmail.com";
  await admin.auth.admin.createUser({
    email: donorEmail,
    password: "password123",
    email_confirm: true,
    user_metadata: { full_name: "Test Donor" },
  });
  const { data: users } = await admin.auth.admin.listUsers();
  const donorId = users.users.find((u) => u.email === donorEmail)?.id;

  for (let i = 1; i <= 4; i++) {
    const fromDate = new Date();
    const toDate = new Date();
    toDate.setHours(toDate.getHours() + 24); // available for 24 hours

    const { data: donation, error: donErr } = await admin
      .from("donations")
      .insert({
        created_by: donorId,
        title: `Test Donation ${i}`,
        donation_type: "CLOTHES",
        quantity: i * 10,
        unit: "ITEMS",
        donor_type: "INDIVIDUAL",
        address: `Test Location ${i}`,
        latitude: BASE_LAT + 0.01 * i,
        longitude: BASE_LNG + 0.01 * i,
        available_from: fromDate.toISOString(),
        available_until: toDate.toISOString(),
        status: "ACTIVE",
        details: { description: `Test donation ${i}` },
      })
      .select()
      .single();

    if (donErr) {
      console.error("Donation insert error:", donErr);
    }

    if (donation) {
      // Claim the donation for the NGO so the admin can assign a collector
      await admin.from("donation_claims").insert({
        donation_id: donation.id,
        ngo_id: ngoId,
        status: "PENDING",
      });
      console.log(`Created and claimed Donation ${i}`);
    }
  }

  console.log("\n=== TEST CREDENTIALS ===");
  console.log("NGO Admin:");
  console.log(`Email: ${adminEmail}`);
  console.log("Password: password123\n");

  console.log("NGO Members:");
  memberEmails.forEach((email, i) => {
    console.log(`Member ${i + 1} Email: ${email}`);
  });
  console.log("Password: password123 (for all members)");
  console.log("========================");
}

setup().catch(console.error);
