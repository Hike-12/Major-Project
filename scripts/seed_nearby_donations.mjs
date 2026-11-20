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

async function main() {
  console.log("--- Setting coordinates for Hope Relief Network ---");
  const { data: ngoData, error: ngoFindErr } = await supabase
    .from("ngos")
    .select("id")
    .eq("name", "Hope Relief Network")
    .maybeSingle();

  if (ngoFindErr || !ngoData) {
    console.error("Hope Relief Network not found in ngos table:", ngoFindErr);
    process.exit(1);
  }
  const ngoId = ngoData.id;
  const ngoLat = 19.076;
  const ngoLng = 72.8777;

  const { error: ngoUpdateErr } = await supabase
    .from("ngos")
    .update({
      latitude: ngoLat,
      longitude: ngoLng,
      address: "123 Hope Street, Bandra West, Mumbai, Maharashtra 400050",
    })
    .eq("id", ngoId);

  if (ngoUpdateErr) {
    console.error("Failed to update NGO coordinates:", ngoUpdateErr);
    process.exit(1);
  }
  console.log(`Updated Hope Relief Network coordinates to (${ngoLat}, ${ngoLng})`);

  // Find a user profile to act as created_by (e.g. assignment.donor or any active user)
  const { data: donorProfiles } = await supabase.from("profiles").select("id").limit(5);
  const donorId = donorProfiles?.[0]?.id || "478b5e2d-ad38-4d4a-9e4e-75097f4f1b55";

  console.log("--- Creating Nearby Active Donations ---");
  const now = new Date();
  const availableFrom = now.toISOString();

  const in3Days = new Date(now.getTime() + 3 * 86400000).toISOString();
  const in5Days = new Date(now.getTime() + 5 * 86400000).toISOString();
  const in7Days = new Date(now.getTime() + 7 * 86400000).toISOString();

  const nearbyDonations = [
    {
      title: "50 Fresh Catered Veg Meal Boxes",
      donation_type: "FOOD",
      description:
        "Hot vegetarian meal boxes freshly packed from a corporate banquet event. Ready for immediate pickup.",
      quantity: 50,
      unit: "meals",
      donor_type: "CORPORATE",
      address: "Taj Lands End, Bandra West, Mumbai",
      latitude: 19.0435, // ~3.8 km from Bandra center
      longitude: 72.8194,
      available_until: in3Days,
      expiry_at: in3Days,
      special_instructions: "Pickup from loading bay 2 behind the kitchen.",
    },
    {
      title: "120 kg Packaged Basmati Rice & Dal",
      donation_type: "FOOD",
      description:
        "Sealed wholesale sacks of premium basmati rice (80kg) and toor dal (40kg). Long shelf life.",
      quantity: 120,
      unit: "kg",
      donor_type: "INDIVIDUAL",
      address: "Linking Road, Khar West, Mumbai",
      latitude: 19.0688, // ~1.5 km away
      longitude: 72.8354,
      available_until: in7Days,
      expiry_at: in7Days,
      special_instructions: "Ground floor apartment, elevator accessible.",
    },
    {
      title: "40 Winter Blankets & Warm Shawls",
      donation_type: "CLOTHES",
      description:
        "Clean, sanitized fleece blankets and woollen shawls suitable for night shelter distribution.",
      quantity: 40,
      unit: "pieces",
      donor_type: "INDIVIDUAL",
      address: "Santacruz West Market Area, Mumbai",
      latitude: 19.0833, // ~2.1 km away
      longitude: 72.8397,
      available_until: in5Days,
      expiry_at: in5Days,
      special_instructions: "Packed in 4 large cardboard boxes.",
    },
    {
      title: "30 Essential First-Aid & Hygiene Kits",
      donation_type: "MEDICINES",
      description:
        "Sealed emergency first-aid boxes with antiseptic liquids, bandages, sterile gauze, and fever relief tablets.",
      quantity: 30,
      unit: "kits",
      donor_type: "CORPORATE",
      address: "BKC Commercial Hub, Bandra East, Mumbai",
      latitude: 19.0657, // ~2.8 km away
      longitude: 72.8685,
      available_until: in5Days,
      expiry_at: in5Days,
      special_instructions: "Collect from Building 4 Reception desk.",
    },
    {
      title: "85 Children Storybooks & School Kits",
      donation_type: "BOOKS",
      description:
        "Primary school English and Hindi storybooks along with notebook sets, pencils, and coloring kits.",
      quantity: 85,
      unit: "kits",
      donor_type: "INDIVIDUAL",
      address: "Pali Hill, Bandra West, Mumbai",
      latitude: 19.0607, // ~2.3 km away
      longitude: 72.8278,
      available_until: in7Days,
      expiry_at: in7Days,
      special_instructions: "Call donor 15 minutes before arrival.",
    },
    {
      title: "25 Family Water Filtration Pitchers",
      donation_type: "HOUSEHOLD_ITEMS",
      description:
        "Brand new gravity-based water purifier pitchers with replacement cartridges for disaster-prone slum clusters.",
      quantity: 25,
      unit: "units",
      donor_type: "CORPORATE",
      address: "Kurla West Near Station, Mumbai",
      latitude: 19.07, // ~3.5 km away
      longitude: 72.879,
      available_until: in5Days,
      expiry_at: in5Days,
      special_instructions:
        "Compact carton boxes, easily transportable by two-wheeler or auto.",
    },
  ];

  for (const item of nearbyDonations) {
    const donationId = randomUUID();
    const { error: insErr } = await supabase.from("donations").insert({
      id: donationId,
      created_by: donorId,
      donation_type: item.donation_type,
      title: item.title,
      description: item.description,
      quantity: item.quantity,
      unit: item.unit,
      donor_type: item.donor_type,
      address: item.address,
      latitude: item.latitude,
      longitude: item.longitude,
      available_from: availableFrom,
      available_until: item.available_until,
      expiry_at: item.expiry_at,
      special_instructions: item.special_instructions,
      details: {},
      status: "ACTIVE",
      created_at: availableFrom,
      updated_at: availableFrom,
    });

    if (insErr) {
      console.error(`Error inserting donation "${item.title}":`, insErr);
    } else {
      console.log(
        `✅ Inserted: "${item.title}" (${item.quantity} ${item.unit}) at ${item.address}`,
      );
    }
  }

  console.log("=== Successfully seeded all nearby active donations! ===");
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
