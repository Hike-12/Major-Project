import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";
import { randomUUID } from "crypto";

dotenv.config();

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SECRET_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  },
);

// Helper to get random integer between min and max
const randomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

// Helper to get a random date within the last X days
const randomDate = (daysAgo) => {
  const date = new Date();
  date.setDate(date.getDate() - Math.random() * daysAgo);
  return date.toISOString();
};

async function main() {
  console.log("Connecting via Supabase API...");

  try {
    // 1. Get user and NGO
    const { data: users, error: userErr } = await supabase.auth.admin.listUsers();
    if (userErr) throw userErr;

    const user = users.users.find((u) => u.email === "assignment.admin@gmail.com");
    if (!user) {
      console.error("assignment.admin@gmail.com not found");
      return;
    }
    const userId = user.id;
    console.log(`Found user: ${userId}`);

    const { data: member, error: memberErr } = await supabase
      .from("ngo_members")
      .select("ngo_id")
      .eq("user_id", userId)
      .single();

    if (memberErr || !member) {
      console.error("NGO not found for user");
      return;
    }
    const ngoId = member.ngo_id;
    console.log(`Found NGO: ${ngoId}`);

    // Create 5 Beneficiaries
    const beneficiaryIds = [];
    for (let i = 0; i < 5; i++) {
      const bId = randomUUID();
      const { error } = await supabase.from("beneficiaries").insert({
        id: bId,
        ngo_id: ngoId,
        full_name: `Sample Beneficiary ${i + 1}`,
        created_at: randomDate(30),
      });
      if (error) console.error(error);
      else beneficiaryIds.push(bId);
    }
    console.log("Created beneficiaries");

    // Create 15 Donations and flows
    for (let i = 0; i < 15; i++) {
      const donationId = randomUUID();
      const claimId = randomUUID();
      const resourceId = randomUUID();

      const createdAgo = randomInt(1, 30);
      const createdAt = new Date();
      createdAt.setDate(createdAt.getDate() - createdAgo);

      const claimedAt = new Date(createdAt);
      claimedAt.setHours(claimedAt.getHours() + randomInt(1, 48));

      const receivedAt = new Date(claimedAt);
      receivedAt.setHours(receivedAt.getHours() + randomInt(1, 72));

      const distributedAt = new Date(receivedAt);
      distributedAt.setHours(distributedAt.getHours() + randomInt(1, 120));

      // 2. Donation
      await supabase.from("donations").insert({
        id: donationId,
        created_by: userId,
        donation_type: "FOOD",
        title: `Sample Food Donation ${i + 1}`,
        status: "RECEIVED",
        is_anonymous: false,
        created_at: createdAt.toISOString(),
      });

      // 3. Claim
      await supabase.from("donation_claims").insert({
        id: claimId,
        donation_id: donationId,
        ngo_id: ngoId,
        claimed_by: userId,
        claimed_at: claimedAt.toISOString(),
      });

      // 4. Resource
      const quantity = randomInt(10, 50);
      await supabase.from("ngo_resources").insert({
        id: resourceId,
        ngo_id: ngoId,
        donation_id: donationId,
        claim_id: claimId,
        title: `Sample Resource ${i + 1}`,
        category: "FOOD",
        quantity: quantity,
        unit: "kg",
        created_at: receivedAt.toISOString(),
      });

      // 5. Allocation & Distribution (distribute half of them)
      if (Math.random() > 0.3 && beneficiaryIds.length > 0) {
        const allocId = randomUUID();
        const distQuantity = randomInt(5, quantity);
        const bId = beneficiaryIds[randomInt(0, beneficiaryIds.length - 1)];

        await supabase.from("resource_allocations").insert({
          id: allocId,
          ngo_id: ngoId,
          resource_id: resourceId,
          beneficiary_id: bId,
          allocated_by: userId,
          quantity: distQuantity,
          created_at: distributedAt.toISOString(),
        });

        await supabase.from("resource_distributions").insert({
          id: randomUUID(),
          allocation_id: allocId,
          ngo_id: ngoId,
          resource_id: resourceId,
          donation_id: donationId,
          distributed_at: distributedAt.toISOString(),
        });
      }
    }
    console.log("Created donations, claims, resources, allocations, and distributions");

    // Create 3 Drives
    for (let i = 0; i < 3; i++) {
      const driveId = randomUUID();
      const driveCreatedAt = randomDate(30);

      await supabase.from("drives").insert({
        id: driveId,
        ngo_id: ngoId,
        title: `Sample Drive ${i + 1}`,
        status: "COMPLETED",
        capacity: 20,
        created_at: driveCreatedAt,
        date: driveCreatedAt,
        start_time: "10:00:00",
        end_time: "14:00:00",
        location: "Sample Location",
        address: "123 Fake St",
        latitude: 0,
        longitude: 0,
        type: "DISTRIBUTION",
      });

      // 5 registrations per drive
      for (let j = 0; j < 5; j++) {
        const regId = randomUUID();
        await supabase.from("drive_registrations").insert({
          id: regId,
          drive_id: driveId,
          user_id: userId,
          status: "ATTENDED",
          created_at: driveCreatedAt,
        });

        // Add attendance
        await supabase.from("drive_attendance").insert({
          id: randomUUID(),
          registration_id: regId,
          drive_id: driveId,
          verified_by: userId,
          hours_logged: randomInt(2, 6),
        });
      }
    }
    console.log("Created drives, registrations, and attendance");

    console.log("Successfully seeded analytics data via REST API!");
  } catch (err) {
    console.error("Error during seeding:", err);
  }
}

main();
