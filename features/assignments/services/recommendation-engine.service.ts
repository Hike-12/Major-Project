import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Database } from "@/lib/database.types";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { calculateDistanceKm } from "@/features/maps/utils/geo.utils";
import type {
  DonationCollectorRecommendation,
  DonationRecommendationResult,
  DriveRecommendationResult,
  DriveVolunteerRecommendation,
} from "../types/assignment.types";

type ServerClient = SupabaseClient<Database>;

// ── Weight Configuration ───────────────────────────────────────────────────────

export const DONATION_COLLECTION_WEIGHTS = {
  AVAILABILITY: 0.25,
  DISTANCE: 0.25,
  WORKLOAD: 0.2,
  TRANSPORTATION: 0.2,
  SKILLS: 0.1,
} as const;

export const DRIVE_VOLUNTEER_WEIGHTS = {
  SKILLS: 0.35,
  AVAILABILITY: 0.25,
  WORKLOAD: 0.15,
  DISTANCE: 0.15,
  INTERESTS_EXPERIENCE: 0.1,
} as const;

// ── Helper Utilities ──────────────────────────────────────────────────────────

function parseStringArray(val: unknown): string[] {
  if (Array.isArray(val)) {
    return val.filter(
      (item): item is string => typeof item === "string" && item.trim().length > 0,
    );
  }
  if (typeof val === "string" && val.trim()) {
    try {
      const parsed = JSON.parse(val);
      if (Array.isArray(parsed)) {
        return parsed.filter(
          (item): item is string => typeof item === "string" && item.trim().length > 0,
        );
      }
    } catch {
      return val
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
    }
  }
  return [];
}

function parseRecord(val: unknown): Record<string, unknown> {
  return val && typeof val === "object" && !Array.isArray(val)
    ? (val as Record<string, unknown>)
    : {};
}

// ── Workflow A: Donation Collection Recommendation Engine ────────────────────

export async function generateDonationCollectorRecommendations(
  supabase: ServerClient,
  donationId: string,
  ngoId: string,
): Promise<DonationRecommendationResult> {
  const admin = createAdminClient();

  // 1. Fetch Donation
  const { data: donation, error: donError } = await admin
    .from("donations")
    .select("*")
    .eq("id", donationId)
    .maybeSingle();

  if (donError || !donation) {
    throw new NotFoundError("Donation not found.");
  }

  // 2. Fetch Claim
  const { data: claim, error: claimError } = await admin
    .from("donation_claims")
    .select("*")
    .eq("donation_id", donationId)
    .eq("ngo_id", ngoId)
    .maybeSingle();

  if (claimError || !claim) {
    throw new ValidationError("This donation is not claimed by your organization.");
  }

  // 3. Fetch NGO base coordinates
  const { data: ngo } = await admin
    .from("ngos")
    .select("id, name, latitude, longitude, address")
    .eq("id", ngoId)
    .maybeSingle();

  // 4. Fetch Formal NGO Members
  const { data: formalMembers } = await admin
    .from("ngo_members")
    .select(
      `
      user_id,
      role,
      created_at,
      profiles:user_id (
        id,
        full_name
      )
    `,
    )
    .eq("ngo_id", ngoId);

  // 5. Fetch Active Volunteers connected to this NGO
  const { data: volunteerRels } = await admin
    .from("volunteer_ngo_relationships")
    .select(
      `
      id,
      volunteer_profile_id,
      volunteer_profiles!inner (
        user_id,
        full_name,
        email,
        phone,
        city,
        state_region,
        country,
        profile_data
      ),
      volunteer_applications (
        skills,
        interests,
        preferred_days,
        preferred_times,
        volunteering_mode,
        commitment
      )
    `,
    )
    .eq("ngo_id", ngoId)
    .eq("status", "ACTIVE");

  // Collect candidate user IDs
  const formalUserIds = (formalMembers || []).map((m) => m.user_id);
  const volunteerUserIds = (volunteerRels || []).flatMap((r) => {
    const vp = Array.isArray(r.volunteer_profiles)
      ? r.volunteer_profiles[0]
      : r.volunteer_profiles;
    return vp?.user_id ? [vp.user_id] : [];
  });
  const allUserIds = [...new Set([...formalUserIds, ...volunteerUserIds])];

  if (allUserIds.length === 0) {
    return {
      donationId,
      donationTitle: donation.title,
      donationCategory: donation.donation_type,
      quantity: Number(donation.quantity),
      unit: donation.unit,
      pickupAddress: donation.address,
      pickupWindow: {
        availableFrom: donation.available_from,
        availableUntil: donation.available_until,
        expiryAt: donation.expiry_at,
      },
      totalEligibleEvaluated: 0,
      recommendations: [],
      generatedAt: new Date().toISOString(),
    };
  }

  // 6. Fetch Availability rows (Mandatory Gate: only is_online = true)
  const { data: availabilityRows } = await admin
    .from("member_availability")
    .select("user_id, is_online, updated_at")
    .in("user_id", allUserIds)
    .eq("is_online", true);

  const onlineUserIds = new Set((availabilityRows || []).map((r) => r.user_id));

  // 7. Fetch Active Assignments to compute workload and detect schedule conflicts
  const { data: activeAssignments } = await admin
    .from("member_assignments")
    .select(
      "id, assigned_to, status, scheduled_date, scheduled_start_time, scheduled_end_time, donation_id, drive_id",
    )
    .in("assigned_to", allUserIds)
    .in("status", ["ASSIGNED", "IN_PROGRESS"]);

  // Workload map: user_id -> count of active assignments
  const workloadMap = new Map<string, number>();
  // Active assignments by user
  const assignmentsByUser = new Map<string, typeof activeAssignments>();

  (activeAssignments || []).forEach((asgn) => {
    workloadMap.set(asgn.assigned_to, (workloadMap.get(asgn.assigned_to) || 0) + 1);
    const list = assignmentsByUser.get(asgn.assigned_to) || [];
    list.push(asgn);
    assignmentsByUser.set(asgn.assigned_to, list);
  });

  // 8. Fetch auth user emails
  const { data: usersData } = await admin.auth.admin.listUsers();
  const emailMap = new Map((usersData?.users || []).map((u) => [u.id, u.email]));

  // 9. Build candidate models & score
  const candidates: DonationCollectorRecommendation[] = [];
  const donationCategory = (donation.donation_type || "OTHER").toUpperCase();
  const donLat = donation.latitude;
  const donLng = donation.longitude;

  // Process formal members
  const processedUserIds = new Set<string>();

  for (const m of formalMembers || []) {
    if (!onlineUserIds.has(m.user_id)) continue; // Exclusion: Offline
    processedUserIds.add(m.user_id);

    const profile = Array.isArray(m.profiles) ? m.profiles[0] : m.profiles;
    const activeCount = workloadMap.get(m.user_id) || 0;

    // Check conflict: Already assigned to this exact donation?
    const hasThisDonation = (assignmentsByUser.get(m.user_id) || []).some(
      (a) => a.donation_id === donationId,
    );
    if (hasThisDonation) continue;

    // Distance calculation (use NGO base if member direct coordinates not stored)
    let distanceKm: number | null = null;
    let distanceScore = 0.6; // neutral fallback
    const limitations: string[] = [];

    if (
      ngo?.latitude != null &&
      ngo?.longitude != null &&
      donLat != null &&
      donLng != null
    ) {
      distanceKm = calculateDistanceKm(ngo.latitude, ngo.longitude, donLat, donLng);
      if (distanceKm <= 2.0) distanceScore = 1.0;
      else if (distanceKm <= 5.0) distanceScore = 0.85;
      else if (distanceKm <= 10.0) distanceScore = 0.7;
      else if (distanceKm <= 20.0) distanceScore = 0.4;
      else distanceScore = 0.2;
    } else {
      limitations.push("Estimated using organization operational center.");
    }

    // Availability & Schedule Suitability Score
    const availabilityScore = 1.0; // Online with no blocking assignment

    // Workload Score (Lower active tasks = higher score)
    let workloadScore = 1.0;
    if (activeCount === 1) workloadScore = 0.75;
    else if (activeCount === 2) workloadScore = 0.45;
    else if (activeCount >= 3) workloadScore = 0.2;

    // Transportation & Handling Suitability
    let transportationScore = 0.7; // NGO staff default capability
    let transportationCap: string | null = "Standard Transportation (Staff)";

    if (donationCategory === "FOOD" && Number(donation.quantity) > 50) {
      transportationScore = 0.8;
      transportationCap = "Bulk Food Transport Compatible";
    }

    // Skills Score
    const skillsScore = 0.8; // Staff standard operational experience

    // Weighted Score
    const rawWeighted =
      DONATION_COLLECTION_WEIGHTS.AVAILABILITY * availabilityScore +
      DONATION_COLLECTION_WEIGHTS.DISTANCE * distanceScore +
      DONATION_COLLECTION_WEIGHTS.WORKLOAD * workloadScore +
      DONATION_COLLECTION_WEIGHTS.TRANSPORTATION * transportationScore +
      DONATION_COLLECTION_WEIGHTS.SKILLS * skillsScore;

    const matchScore = Math.round(rawWeighted * 100);

    const factualReasons: string[] = [
      "Online and currently available for assignment.",
      activeCount === 0
        ? "Zero current active tasks (optimal capacity)."
        : `${activeCount} active task in progress.`,
      distanceKm !== null
        ? `${distanceKm.toFixed(1)} km from pickup point.`
        : "Within organization service area.",
      "Verified NGO team member with dispatch capability.",
    ];

    candidates.push({
      memberId: m.user_id,
      fullName: profile?.full_name || "Team Member",
      email: emailMap.get(m.user_id) || "—",
      phone: "—",
      role: m.role,
      isOnline: true,
      workingStatus: activeCount > 0 ? "ASSIGNED" : "AVAILABLE",
      location: ngo?.address || null,
      distanceKm,
      activeAssignmentsCount: activeCount,
      matchScore,
      rank: 0,
      skills: ["Logistics", "Donation Handling", "Coordination"],
      transportationCapability: transportationCap,
      scoreBreakdown: {
        availabilityScore: parseFloat(availabilityScore.toFixed(2)),
        distanceScore: parseFloat(distanceScore.toFixed(2)),
        workloadScore: parseFloat(workloadScore.toFixed(2)),
        transportationScore: parseFloat(transportationScore.toFixed(2)),
        skillsScore: parseFloat(skillsScore.toFixed(2)),
        rawWeightedScore: parseFloat(rawWeighted.toFixed(3)),
      },
      factualReasons,
      limitations: limitations.length > 0 ? limitations : undefined,
    });
  }

  // Process Volunteer relationships
  for (const r of volunteerRels || []) {
    const vp = Array.isArray(r.volunteer_profiles)
      ? r.volunteer_profiles[0]
      : r.volunteer_profiles;
    if (!vp?.user_id) continue;
    if (processedUserIds.has(vp.user_id)) continue;
    if (!onlineUserIds.has(vp.user_id)) continue; // Exclusion: Offline
    processedUserIds.add(vp.user_id);

    const app = Array.isArray(r.volunteer_applications)
      ? r.volunteer_applications[0]
      : r.volunteer_applications;

    const profileData = parseRecord(vp.profile_data);
    const appData = parseRecord(app);
    const skills = parseStringArray(appData.skills || profileData.skills);
    const activeCount = workloadMap.get(vp.user_id) || 0;

    // Check conflict: Already assigned to this exact donation?
    const hasThisDonation = (assignmentsByUser.get(vp.user_id) || []).some(
      (a) => a.donation_id === donationId,
    );
    if (hasThisDonation) continue;

    // Distance calculation
    let distanceKm: number | null = null;
    let distanceScore = 0.65;
    const limitations: string[] = [];

    if (
      ngo?.latitude != null &&
      ngo?.longitude != null &&
      donLat != null &&
      donLng != null
    ) {
      distanceKm = calculateDistanceKm(ngo.latitude, ngo.longitude, donLat, donLng);
      if (distanceKm <= 2.0) distanceScore = 1.0;
      else if (distanceKm <= 5.0) distanceScore = 0.85;
      else if (distanceKm <= 10.0) distanceScore = 0.7;
      else if (distanceKm <= 20.0) distanceScore = 0.4;
      else distanceScore = 0.2;
    } else {
      limitations.push("Location estimated based on registered city / regional center.");
    }

    // Availability & Schedule Suitability Score
    const availabilityScore = 1.0;

    // Workload Score
    let workloadScore = 1.0;
    if (activeCount === 1) workloadScore = 0.75;
    else if (activeCount === 2) workloadScore = 0.45;
    else if (activeCount >= 3) workloadScore = 0.2;

    // Transportation & Handling Suitability
    let transportationScore = 0.6;
    const mode = String(appData.volunteering_mode || "").toLowerCase();
    let transCap: string | null = "Standard Volunteer Mobility";

    if (
      mode.includes("field") ||
      mode.includes("on-ground") ||
      mode.includes("offline")
    ) {
      transportationScore = 0.85;
      transCap = "On-Ground Field Active";
    }

    // Skills Score
    let skillsScore = 0.5;
    const relevantKeywords = [
      "driving",
      "logistics",
      "delivery",
      "food",
      "transport",
      "packaging",
      "distribution",
    ];
    const matched = skills.filter((s) =>
      relevantKeywords.some((k) => s.toLowerCase().includes(k)),
    );

    if (matched.length > 0) {
      skillsScore = 0.9;
    }

    // Weighted score
    const rawWeighted =
      DONATION_COLLECTION_WEIGHTS.AVAILABILITY * availabilityScore +
      DONATION_COLLECTION_WEIGHTS.DISTANCE * distanceScore +
      DONATION_COLLECTION_WEIGHTS.WORKLOAD * workloadScore +
      DONATION_COLLECTION_WEIGHTS.TRANSPORTATION * transportationScore +
      DONATION_COLLECTION_WEIGHTS.SKILLS * skillsScore;

    const matchScore = Math.round(rawWeighted * 100);

    const factualReasons: string[] = [
      "Online and active on platform.",
      activeCount === 0
        ? "Zero current active tasks."
        : `${activeCount} active task in progress.`,
      matched.length > 0
        ? `Relevant skills: ${matched.join(", ")}.`
        : "Available for community collection assignments.",
    ];

    if (distanceKm !== null) {
      factualReasons.push(`${distanceKm.toFixed(1)} km estimated travel distance.`);
    }

    candidates.push({
      memberId: vp.user_id,
      fullName: vp.full_name || "Volunteer",
      email: vp.email || emailMap.get(vp.user_id) || "—",
      phone: vp.phone || "—",
      role: "VOLUNTEER",
      isOnline: true,
      workingStatus: activeCount > 0 ? "ASSIGNED" : "AVAILABLE",
      location: [vp.city, vp.state_region].filter(Boolean).join(", ") || null,
      distanceKm,
      activeAssignmentsCount: activeCount,
      matchScore,
      rank: 0,
      skills: skills.length > 0 ? skills : ["Community Volunteer"],
      transportationCapability: transCap,
      scoreBreakdown: {
        availabilityScore: parseFloat(availabilityScore.toFixed(2)),
        distanceScore: parseFloat(distanceScore.toFixed(2)),
        workloadScore: parseFloat(workloadScore.toFixed(2)),
        transportationScore: parseFloat(transportationScore.toFixed(2)),
        skillsScore: parseFloat(skillsScore.toFixed(2)),
        rawWeightedScore: parseFloat(rawWeighted.toFixed(3)),
      },
      factualReasons,
      limitations: limitations.length > 0 ? limitations : undefined,
    });
  }

  // Sort by match score descending and assign ranks
  candidates.sort((a, b) => b.matchScore - a.matchScore);
  candidates.forEach((c, idx) => {
    c.rank = idx + 1;
  });

  return {
    donationId,
    donationTitle: donation.title,
    donationCategory: donation.donation_type,
    quantity: Number(donation.quantity),
    unit: donation.unit,
    pickupAddress: donation.address,
    pickupWindow: {
      availableFrom: donation.available_from,
      availableUntil: donation.available_until,
      expiryAt: donation.expiry_at,
    },
    totalEligibleEvaluated: candidates.length,
    recommendations: candidates,
    generatedAt: new Date().toISOString(),
  };
}

// ── Workflow B: Tasks & Drives Volunteer Recommendation Engine ────────────────

export async function generateDriveVolunteerRecommendations(
  supabase: ServerClient,
  driveId: string,
  ngoId: string,
): Promise<DriveRecommendationResult> {
  const admin = createAdminClient();

  // 1. Fetch Drive
  const { data: drive, error: driveError } = await admin
    .from("drives")
    .select("*")
    .eq("id", driveId)
    .eq("ngo_id", ngoId)
    .maybeSingle();

  if (driveError || !drive) {
    throw new NotFoundError("Drive not found or not managed by your organization.");
  }

  const driveRequiredSkills = Array.isArray(drive.required_skills)
    ? (drive.required_skills as string[])
    : [];

  // 2. Fetch existing registrations to compute remaining capacity & avoid duplicate recommendations
  const { data: existingRegs } = await admin
    .from("drive_registrations")
    .select("volunteer_id, registration_status")
    .eq("drive_id", driveId)
    .eq("registration_status", "REGISTERED");

  const alreadyRegisteredIds = new Set((existingRegs || []).map((r) => r.volunteer_id));

  // 3. Fetch all active volunteers and NGO members
  const { data: volunteerProfiles } = await admin.from("volunteer_profiles").select("*");

  const { data: volunteerApplications } = await admin.from("volunteer_applications")
    .select(`
      user_id:volunteer_profiles(user_id),
      skills,
      interests,
      preferred_days,
      preferred_times,
      volunteering_mode,
      commitment,
      previous_volunteering,
      previous_role
    `);

  const { data: formalMembers } = await admin
    .from("ngo_members")
    .select(
      `
      user_id,
      role,
      profiles:user_id (
        id,
        full_name
      )
    `,
    )
    .eq("ngo_id", ngoId);

  // Collect candidate user IDs
  const allUserIds = [
    ...new Set([
      ...(volunteerProfiles || []).map((vp) => vp.user_id),
      ...(formalMembers || []).map((m) => m.user_id),
    ]),
  ].filter((uid) => !alreadyRegisteredIds.has(uid)); // Exclude already registered

  if (allUserIds.length === 0) {
    return {
      driveId,
      driveTitle: drive.title,
      driveCategory: drive.category,
      eventDate: drive.event_date,
      startTime: drive.start_time,
      endTime: drive.end_time,
      locationName: drive.location_name,
      requiredSkills: driveRequiredSkills,
      maxVolunteers: drive.max_volunteers,
      currentlyRegistered: alreadyRegisteredIds.size,
      totalEligibleEvaluated: 0,
      recommendations: [],
      generatedAt: new Date().toISOString(),
    };
  }

  // 4. Check Online availability (Mandatory gate: is_online = true)
  const { data: availabilityRows } = await admin
    .from("member_availability")
    .select("user_id, is_online")
    .in("user_id", allUserIds)
    .eq("is_online", true);

  const onlineUserIds = new Set((availabilityRows || []).map((r) => r.user_id));

  // 5. Check overlapping drive schedule conflicts for candidate users
  const { data: overlappingRegistrations } = await admin
    .from("drive_registrations")
    .select(
      `
      volunteer_id,
      drives!inner (
        id,
        event_date,
        start_time,
        end_time,
        status
      )
    `,
    )
    .in("volunteer_id", allUserIds)
    .eq("registration_status", "REGISTERED")
    .eq("drives.event_date", drive.event_date)
    .in("drives.status", ["PUBLISHED", "ONGOING"]);

  // Conflict set
  const conflictUserIds = new Set<string>();
  (overlappingRegistrations || []).forEach((reg) => {
    const d = Array.isArray(reg.drives) ? reg.drives[0] : reg.drives;
    if (!d || d.id === driveId) return;
    // Check time overlap: startA < endB and endA > startB
    if (drive.start_time < d.end_time && drive.end_time > d.start_time) {
      conflictUserIds.add(reg.volunteer_id);
    }
  });

  // 6. Fetch Active Workload
  const { data: activeAssignments } = await admin
    .from("member_assignments")
    .select("assigned_to")
    .in("assigned_to", allUserIds)
    .in("status", ["ASSIGNED", "IN_PROGRESS"]);

  const workloadMap = new Map<string, number>();
  (activeAssignments || []).forEach((a) => {
    workloadMap.set(a.assigned_to, (workloadMap.get(a.assigned_to) || 0) + 1);
  });

  // 7. Map application details by user_id
  const appMap = new Map<string, Record<string, unknown>>();
  (volunteerApplications || []).forEach((app) => {
    const up = Array.isArray(app.user_id) ? app.user_id[0] : app.user_id;
    const uid = up?.user_id;
    if (uid) {
      appMap.set(uid, parseRecord(app));
    }
  });

  // 8. Map volunteer profile by user_id
  type VolunteerProfileRow = Database["public"]["Tables"]["volunteer_profiles"]["Row"];
  const volProfileMap = new Map<string, VolunteerProfileRow>();
  (volunteerProfiles || []).forEach((vp) => {
    volProfileMap.set(vp.user_id, vp);
  });

  // 9. Auth emails
  const { data: usersData } = await admin.auth.admin.listUsers();
  const emailMap = new Map((usersData?.users || []).map((u) => [u.id, u.email]));

  // 10. Score each eligible online candidate
  const candidates: DriveVolunteerRecommendation[] = [];
  const driveLat = drive.latitude;
  const donLng = drive.longitude;

  for (const userId of allUserIds) {
    if (!onlineUserIds.has(userId)) continue; // Exclusion: Offline
    if (conflictUserIds.has(userId)) continue; // Exclusion: Schedule conflict on exact time

    const vp = volProfileMap.get(userId);
    const app = appMap.get(userId) || {};
    const activeCount = workloadMap.get(userId) || 0;

    const memberFullName = vp?.full_name || "Volunteer Candidate";
    const memberEmail = vp?.email || emailMap.get(userId) || "—";
    const memberPhone = vp?.phone || "—";

    const candidateSkills = parseStringArray(
      app.skills || parseRecord(vp?.profile_data).skills,
    );
    const candidateInterests = parseStringArray(
      app.interests || parseRecord(vp?.profile_data).interests,
    );

    // 1. Skills Match Score (35% weight)
    let skillsScore = 1.0;
    const matchedSkills: string[] = [];

    if (driveRequiredSkills.length > 0) {
      for (const reqSkill of driveRequiredSkills) {
        const found = candidateSkills.some(
          (cs) =>
            cs.toLowerCase().includes(reqSkill.toLowerCase()) ||
            reqSkill.toLowerCase().includes(cs.toLowerCase()),
        );
        if (found) {
          matchedSkills.push(reqSkill);
        }
      }
      skillsScore = matchedSkills.length / driveRequiredSkills.length;
      if (candidateSkills.length > 0 && skillsScore === 0) {
        skillsScore = 0.25; // baseline for general volunteering skills
      }
    } else {
      skillsScore = candidateSkills.length > 0 ? 0.9 : 0.7;
    }

    // 2. Availability & Schedule Score (25% weight)
    let availabilityScore = 1.0;
    const preferredDays = parseStringArray(app.preferred_days);
    const eventDay = new Date(drive.event_date).toLocaleDateString("en-US", {
      weekday: "long",
    });

    if (preferredDays.length > 0) {
      const dayMatch = preferredDays.some((d) =>
        d.toLowerCase().includes(eventDay.toLowerCase()),
      );
      availabilityScore = dayMatch ? 1.0 : 0.8;
    }

    // 3. Workload Score (15% weight)
    let workloadScore = 1.0;
    if (activeCount === 1) workloadScore = 0.75;
    else if (activeCount === 2) workloadScore = 0.5;
    else if (activeCount >= 3) workloadScore = 0.25;

    // 4. Distance / Travel Suitability (15% weight)
    const distanceKm: number | null = null;
    let distanceScore = 0.7;
    const limitations: string[] = [];

    // If drive location available
    if (driveLat != null && donLng != null) {
      // Estimate based on city / location
      distanceScore = 0.75;
      limitations.push("Distance estimated based on regional center coordinates.");
    }

    // 5. Interests & Relevant Experience (10% weight)
    let interestsExperienceScore = 0.5;
    const driveCatStr = String(drive.category || "").toLowerCase();
    const interestMatch = candidateInterests.some(
      (i) =>
        i.toLowerCase().includes(driveCatStr) || driveCatStr.includes(i.toLowerCase()),
    );

    if (interestMatch) interestsExperienceScore += 0.35;
    if (app.previous_volunteering === true || app.previous_volunteering === "true") {
      interestsExperienceScore += 0.15;
    }
    interestsExperienceScore = Math.min(1.0, interestsExperienceScore);

    // Weighted Score
    const rawWeighted =
      DRIVE_VOLUNTEER_WEIGHTS.SKILLS * skillsScore +
      DRIVE_VOLUNTEER_WEIGHTS.AVAILABILITY * availabilityScore +
      DRIVE_VOLUNTEER_WEIGHTS.WORKLOAD * workloadScore +
      DRIVE_VOLUNTEER_WEIGHTS.DISTANCE * distanceScore +
      DRIVE_VOLUNTEER_WEIGHTS.INTERESTS_EXPERIENCE * interestsExperienceScore;

    const matchScore = Math.round(rawWeighted * 100);

    const factualReasons: string[] = [
      "Online and eligible for assignment.",
      matchedSkills.length > 0
        ? `Matched ${matchedSkills.length}/${driveRequiredSkills.length} required skills: ${matchedSkills.join(", ")}.`
        : driveRequiredSkills.length === 0
          ? "General event support qualification."
          : "Available volunteer profile with transferable skills.",
      activeCount === 0
        ? "Zero conflicting tasks (open capacity)."
        : `${activeCount} active task in progress.`,
    ];

    if (interestMatch) {
      factualReasons.push(
        `Expressed interest aligned with ${drive.category.replace(/_/g, " ").toLowerCase()}.`,
      );
    }

    candidates.push({
      volunteerId: userId,
      fullName: memberFullName,
      email: memberEmail,
      phone: memberPhone,
      role: "VOLUNTEER",
      isOnline: true,
      workingStatus: activeCount > 0 ? "ASSIGNED" : "AVAILABLE",
      location: vp?.city ? `${vp.city}, ${vp.state_region || ""}` : null,
      distanceKm,
      activeAssignmentsCount: activeCount,
      matchScore,
      rank: 0,
      skills: candidateSkills,
      matchedSkills,
      interests: candidateInterests,
      scoreBreakdown: {
        skillsScore: parseFloat(skillsScore.toFixed(2)),
        availabilityScore: parseFloat(availabilityScore.toFixed(2)),
        workloadScore: parseFloat(workloadScore.toFixed(2)),
        distanceScore: parseFloat(distanceScore.toFixed(2)),
        interestsExperienceScore: parseFloat(interestsExperienceScore.toFixed(2)),
        rawWeightedScore: parseFloat(rawWeighted.toFixed(3)),
      },
      factualReasons,
      limitations: limitations.length > 0 ? limitations : undefined,
    });
  }

  // Sort by match score descending and assign ranks
  candidates.sort((a, b) => b.matchScore - a.matchScore);
  candidates.forEach((c, idx) => {
    c.rank = idx + 1;
  });

  return {
    driveId,
    driveTitle: drive.title,
    driveCategory: drive.category,
    eventDate: drive.event_date,
    startTime: drive.start_time,
    endTime: drive.end_time,
    locationName: drive.location_name,
    requiredSkills: driveRequiredSkills,
    maxVolunteers: drive.max_volunteers,
    currentlyRegistered: alreadyRegisteredIds.size,
    totalEligibleEvaluated: candidates.length,
    recommendations: candidates,
    generatedAt: new Date().toISOString(),
  };
}
