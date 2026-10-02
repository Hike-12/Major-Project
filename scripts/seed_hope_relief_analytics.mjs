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

const randomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

async function findUserByEmail(email) {
  let page = 1;
  while (true) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 50 });
    if (error || !data?.users?.length) break;
    const found = data.users.find((u) => u.email === email);
    if (found) return found;
    page++;
  }
  return null;
}

async function main() {
  console.log("Seeding Analytics Data for Hope Relief Network (ngo@gmail.com)...");

  const user = await findUserByEmail("ngo@gmail.com");
  if (!user) {
    console.error("User ngo@gmail.com not found in auth.users!");
    process.exit(1);
  }
  const userId = user.id;
  console.log(`Found User ID: ${userId}`);

  const { data: member, error: memberErr } = await supabase
    .from("ngo_members")
    .select("ngo_id, role, ngos(*)")
    .eq("user_id", userId)
    .single();

  if (memberErr || !member) {
    console.error("NGO Membership not found for user:", memberErr);
    process.exit(1);
  }
  const ngoId = member.ngo_id;
  console.log(`Target NGO: ${member.ngos?.name} (${ngoId})`);

  // 1. Beneficiaries: Create 12 active beneficiaries
  console.log("--- Seeding Beneficiaries ---");
  const beneficiaryNames = [
    "Aarav Sharma",
    "Priya Patel",
    "Rahul Verma",
    "Sneha Kulkarni",
    "Vikram Malhotra",
    "Ananya Deshmukh",
    "Rohan Gupta",
    "Pooja Nair",
    "Deepak Joshi",
    "Kavita Shinde",
    "Imran Khan",
    "Fatima Sheikh",
  ];

  const beneficiaryIds = [];
  for (let i = 0; i < beneficiaryNames.length; i++) {
    const bId = randomUUID();
    const daysAgo = randomInt(5, 30);
    const createdAt = new Date();
    createdAt.setDate(createdAt.getDate() - daysAgo);

    const { error: bErr } = await supabase.from("beneficiaries").insert({
      id: bId,
      ngo_id: ngoId,
      full_name: beneficiaryNames[i],
      household_size: randomInt(2, 6),
      status: "ACTIVE",
      created_by: userId,
      created_at: createdAt.toISOString(),
      updated_at: createdAt.toISOString(),
    });

    if (bErr) {
      console.error(`Error inserting beneficiary ${beneficiaryNames[i]}:`, bErr);
    } else {
      beneficiaryIds.push(bId);
    }
  }
  console.log(`Successfully created ${beneficiaryIds.length} beneficiaries.`);

  // 2. Donation Categories & Items
  const items = [
    {
      type: "FOOD",
      title: "Surplus Cooked Meals",
      unit: "meals",
      minQty: 20,
      maxQty: 100,
    },
    {
      type: "FOOD",
      title: "Packaged Rice & Pulses",
      unit: "kg",
      minQty: 50,
      maxQty: 250,
    },
    {
      type: "FOOD",
      title: "Fresh Vegetable Crates",
      unit: "crates",
      minQty: 10,
      maxQty: 40,
    },
    {
      type: "CLOTHES",
      title: "Winter Blankets & Jackets",
      unit: "pieces",
      minQty: 25,
      maxQty: 80,
    },
    {
      type: "CLOTHES",
      title: "Children School Uniforms",
      unit: "sets",
      minQty: 15,
      maxQty: 60,
    },
    {
      type: "MEDICINES",
      title: "First Aid & Antiseptic Kits",
      unit: "kits",
      minQty: 10,
      maxQty: 50,
    },
    {
      type: "MEDICINES",
      title: "Essential OTC Relief Supplies",
      unit: "packs",
      minQty: 20,
      maxQty: 100,
    },
    {
      type: "BOOKS",
      title: "Primary School Textbooks",
      unit: "books",
      minQty: 30,
      maxQty: 150,
    },
    {
      type: "HOUSEHOLD_ITEMS",
      title: "Sanitation & Hygiene Packs",
      unit: "kits",
      minQty: 25,
      maxQty: 90,
    },
  ];

  console.log("--- Seeding 30-Day Operational Time Series ---");
  // Generate daily activities across the last 30 days
  let totalDonations = 0;
  let totalClaims = 0;
  let totalReceived = 0;
  let totalDistributions = 0;

  for (let dayOffset = 29; dayOffset >= 0; dayOffset--) {
    const baseDate = new Date();
    baseDate.setDate(baseDate.getDate() - dayOffset);

    // Activity intensity varies across days (some days 1-4 events, some 0-1)
    const isHighActivityDay = dayOffset % 3 === 0 || dayOffset % 7 === 0;
    const eventsToday = isHighActivityDay ? randomInt(2, 4) : randomInt(1, 2);

    for (let e = 0; e < eventsToday; e++) {
      const itemConfig = items[randomInt(0, items.length - 1)];
      const donationId = randomUUID();
      const claimId = randomUUID();
      const resourceId = randomUUID();

      const createdTime = new Date(baseDate);
      createdTime.setHours(randomInt(8, 11), randomInt(0, 59));

      const claimTime = new Date(createdTime);
      claimTime.setMinutes(claimTime.getMinutes() + randomInt(30, 240));

      const isReceived = dayOffset > 0 || Math.random() > 0.15;
      const receiveTime = new Date(claimTime);
      receiveTime.setHours(receiveTime.getHours() + randomInt(2, 24));

      const qty = randomInt(itemConfig.minQty, itemConfig.maxQty);

      const untilTime = new Date(createdTime);
      untilTime.setDate(untilTime.getDate() + 7);

      // A. Insert Donation
      const { error: dErr } = await supabase.from("donations").insert({
        id: donationId,
        created_by: userId,
        donation_type: itemConfig.type,
        title: `${itemConfig.title} #${randomInt(100, 999)}`,
        description: `Community donation of ${itemConfig.title} received for local relief.`,
        quantity: qty,
        unit: itemConfig.unit,
        donor_type: "INDIVIDUAL",
        address: "100 Relief Avenue, Mumbai",
        latitude: 19.076,
        longitude: 72.8777,
        available_from: createdTime.toISOString(),
        available_until: untilTime.toISOString(),
        expiry_at: untilTime.toISOString(),
        details: {},
        status: isReceived ? "RECEIVED" : "ACTIVE",
        created_at: createdTime.toISOString(),
        updated_at: createdTime.toISOString(),
      });
      if (dErr) {
        console.error("Error inserting donation:", dErr);
        continue;
      }
      totalDonations++;

      // B. Insert Claim
      const { error: cErr } = await supabase.from("donation_claims").insert({
        id: claimId,
        donation_id: donationId,
        ngo_id: ngoId,
        claimed_by: userId,
        claimed_at: claimTime.toISOString(),
        received_at: isReceived ? receiveTime.toISOString() : null,
      });
      if (cErr) {
        console.error("Error inserting claim:", cErr);
        continue;
      }
      totalClaims++;

      if (isReceived) {
        totalReceived++;

        // Determine allocation percentage (40% - 90%)
        const shouldDistribute = beneficiaryIds.length > 0 && Math.random() > 0.2;
        const allocQty = shouldDistribute
          ? Math.round(qty * (randomInt(40, 90) / 100))
          : 0;
        const resStatus =
          allocQty >= qty
            ? "ALLOCATED"
            : allocQty > 0
              ? "PARTIALLY_ALLOCATED"
              : "AVAILABLE";

        // C. Insert NGO Resource
        const { error: rErr } = await supabase.from("ngo_resources").insert({
          id: resourceId,
          ngo_id: ngoId,
          donation_id: donationId,
          claim_id: claimId,
          title: itemConfig.title,
          category: itemConfig.type,
          description: `Inventory stock from donation #${donationId.slice(0, 8)}`,
          quantity: qty,
          allocated_quantity: allocQty,
          unit: itemConfig.unit,
          status: resStatus,
          received_at: receiveTime.toISOString(),
          received_by: userId,
          created_at: receiveTime.toISOString(),
          updated_at: receiveTime.toISOString(),
        });
        if (rErr) {
          console.error("Error inserting resource:", rErr);
          continue;
        }

        // D. Insert Allocations & Distributions
        if (shouldDistribute && allocQty > 0) {
          // Distribute across 1 to 3 beneficiaries
          const numRecipients = Math.min(beneficiaryIds.length, randomInt(1, 3));
          let remainingAlloc = allocQty;

          for (let r = 0; r < numRecipients; r++) {
            if (remainingAlloc <= 0) break;
            const portion =
              r === numRecipients - 1
                ? remainingAlloc
                : Math.max(1, Math.round(remainingAlloc / (numRecipients - r)));
            remainingAlloc -= portion;

            const bId = beneficiaryIds[randomInt(0, beneficiaryIds.length - 1)];
            const allocId = randomUUID();
            const distTime = new Date(receiveTime);
            distTime.setHours(distTime.getHours() + randomInt(4, 48));

            // Insert Allocation
            const { error: aErr } = await supabase.from("resource_allocations").insert({
              id: allocId,
              ngo_id: ngoId,
              resource_id: resourceId,
              beneficiary_id: bId,
              allocated_by: userId,
              quantity: portion,
              unit: itemConfig.unit,
              status: "COMPLETED",
              allocated_at: distTime.toISOString(),
              created_at: distTime.toISOString(),
              updated_at: distTime.toISOString(),
            });
            if (aErr) {
              console.error("Error inserting allocation:", aErr);
              continue;
            }

            // Insert Distribution
            const { error: distErr } = await supabase
              .from("resource_distributions")
              .insert({
                id: randomUUID(),
                allocation_id: allocId,
                ngo_id: ngoId,
                resource_id: resourceId,
                donation_id: donationId,
                beneficiary_id: bId,
                distributed_by: userId,
                category: itemConfig.type,
                quantity: portion,
                unit: itemConfig.unit,
                status: "COMPLETED",
                distributed_at: distTime.toISOString(),
                created_at: distTime.toISOString(),
                updated_at: distTime.toISOString(),
              });
            if (distErr) {
              console.error("Error inserting distribution:", distErr);
            } else {
              totalDistributions++;
            }
          }
        }
      }
    }
  }
  console.log(
    `Summary of 30-day timeline: Donations=${totalDonations}, Claims=${totalClaims}, Receipts=${totalReceived}, Distributions=${totalDistributions}`,
  );

  // 3. Drives & Volunteer Attendance
  console.log("--- Seeding Relief Drives & Volunteer Attendance ---");
  const driveConfigs = [
    {
      title: "Dharavi Slum Nutrition & Rations Drive",
      cat: "FOOD_DISTRIBUTION",
      daysAgo: 24,
      hours: 4.5,
      vols: 8,
    },
    {
      title: "Bandra Community Medical & Health Camp",
      cat: "MEDICAL",
      daysAgo: 17,
      hours: 5.0,
      vols: 12,
    },
    {
      title: "Kurla Monsoon Flood Aid & Shelter Prep",
      cat: "DISASTER_RELIEF",
      daysAgo: 10,
      hours: 6.0,
      vols: 15,
    },
    {
      title: "Andheri East Winter Clothing Drive",
      cat: "DONATION_DISTRIBUTION",
      daysAgo: 3,
      hours: 3.5,
      vols: 10,
    },
  ];

  for (const drive of driveConfigs) {
    const driveId = randomUUID();
    const driveDate = new Date();
    driveDate.setDate(driveDate.getDate() - drive.daysAgo);
    const dateStr = driveDate.toISOString().split("T")[0];

    const deadline = new Date(driveDate);
    deadline.setDate(deadline.getDate() - 2);

    const { error: drErr } = await supabase.from("drives").insert({
      id: driveId,
      ngo_id: ngoId,
      created_by: userId,
      title: drive.title,
      category: drive.cat,
      description: `Comprehensive community relief drive organized by Hope Relief Network on ${dateStr}.`,
      location_name: "Community Center Hub",
      address: "100 Central Relief Road, Mumbai",
      latitude: 19.076,
      longitude: 72.8777,
      event_date: dateStr,
      start_time: "09:00:00",
      end_time: "14:00:00",
      registration_deadline: deadline.toISOString(),
      max_volunteers: 30,
      min_volunteers: 2,
      status: "COMPLETED",
      created_at: deadline.toISOString(),
      updated_at: driveDate.toISOString(),
    });

    if (drErr) {
      console.error(`Error inserting drive ${drive.title}:`, drErr);
      continue;
    }

    // Register user as a volunteer and mark present with hours
    const regId = randomUUID();
    const { error: regErr } = await supabase.from("drive_registrations").insert({
      id: regId,
      drive_id: driveId,
      volunteer_id: userId,
      registration_status: "REGISTERED",
      attendance_status: "PRESENT",
      volunteer_hours: drive.hours,
      registered_at: deadline.toISOString(),
    });

    if (regErr) {
      console.error("Error inserting drive registration:", regErr);
    }
  }
  console.log("Successfully seeded 4 completed relief drives with volunteer hours.");

  console.log(
    "=== All analytics data for Hope Relief Network (ngo@gmail.com) seeded successfully! ===",
  );
}

main().catch((err) => {
  console.error("Fatal execution error:", err);
  process.exit(1);
});
