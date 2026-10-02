/**
 * Server-side availability service.
 *
 * Provides:
 *  - getOwnAvailability  — read the current user's availability row
 *  - setOwnAvailability  — upsert the current user's is_online flag
 *  - getNgoMemberAvailability — rich availability list for an NGO (admin view)
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Database } from "@/lib/database.types";
import { AppError } from "@/lib/errors";
import type {
  MemberAvailabilityRecord,
  MemberAvailabilityItem,
  NgoMemberAvailabilitySummary,
  NgoMemberAvailabilityResponse,
  WorkingStatus,
} from "../types/availability.types";

type ServerClient = SupabaseClient<Database>;

/**
 * Fetch the current user's availability record.
 * Returns is_online: false when no row exists yet (never toggled).
 */
export async function getOwnAvailability(
  supabase: ServerClient,
  userId: string,
): Promise<MemberAvailabilityRecord> {
  const { data, error } = await supabase
    .from("member_availability")
    .select("user_id, is_online, updated_at")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    throw new AppError("DATABASE_ERROR", error.message, 500);
  }

  return {
    userId,
    isOnline: data?.is_online ?? false,
    updatedAt: data?.updated_at ?? new Date().toISOString(),
  };
}

/**
 * Upsert the current user's online/offline status via the
 * SECURITY DEFINER RPC `set_member_availability`.
 * Using the RPC ensures the DB-layer policy is the enforcement point.
 */
export async function setOwnAvailability(
  supabase: ServerClient,
  isOnline: boolean,
): Promise<void> {
  const { error } = await supabase.rpc("set_member_availability", {
    p_is_online: isOnline,
  });
  if (error) {
    throw new AppError(
      "DATABASE_ERROR",
      error.message || "Failed to update availability.",
      500,
    );
  }
}

/**
 * Derive the WorkingStatus from online flag + drive registration.
 */
function deriveWorkingStatus(
  isOnline: boolean,
  activeAssignment: MemberAvailabilityItem["activeAssignment"] | null,
): WorkingStatus {
  if (!isOnline) return "OFFLINE";
  if (!activeAssignment) return "AVAILABLE";
  if (activeAssignment.isWorking) return "WORKING";
  // REGISTERED for an ONGOING or future drive → Assigned
  return "ASSIGNED";
}

/**
 * Fetch rich availability data for all members of a given NGO.
 * Requires an admin client to bypass RLS for cross-table joins.
 */
export async function getNgoMemberAvailability(
  ngoId: string,
): Promise<NgoMemberAvailabilityResponse> {
  const admin = createAdminClient();

  // 1. Fetch NGO name
  const { data: ngo, error: ngoError } = await admin
    .from("ngos")
    .select("id, name")
    .eq("id", ngoId)
    .single();

  if (ngoError || !ngo) {
    throw new AppError("NOT_FOUND", "NGO not found.", 404);
  }

  // 2. Fetch formal NGO members (NGO_ADMIN / NGO_MEMBER)
  const { data: ngoMembers, error: membersError } = await admin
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
    .eq("ngo_id", ngoId)
    .order("created_at", { ascending: true });

  if (membersError) {
    throw new AppError("DATABASE_ERROR", membersError.message, 500);
  }

  // 3. Fetch volunteer relationships for this NGO
  const { data: volunteerRels } = await admin
    .from("volunteer_ngo_relationships")
    .select(
      `
      id,
      volunteer_profiles!inner (
        user_id,
        full_name,
        email,
        profile_data
      ),
      volunteer_applications (
        skills,
        interests
      )
    `,
    )
    .eq("ngo_id", ngoId)
    .eq("status", "ACTIVE");

  // 4. Collect all user IDs
  const formalUserIds = (ngoMembers || []).map((m) => m.user_id);
  const volunteerUserIds = (volunteerRels || []).flatMap((r) => {
    const vp = Array.isArray(r.volunteer_profiles)
      ? r.volunteer_profiles[0]
      : r.volunteer_profiles;
    return vp?.user_id ? [vp.user_id] : [];
  });
  const allUserIds = [...new Set([...formalUserIds, ...volunteerUserIds])];

  if (allUserIds.length === 0) {
    return {
      ngo: { id: ngo.id, name: ngo.name },
      members: [],
      summary: {
        totalMembers: 0,
        onlineMembers: 0,
        availableMembers: 0,
        workingMembers: 0,
      },
    };
  }

  // 5. Fetch availability rows for all members in one query
  const { data: availabilityRows } = await admin
    .from("member_availability")
    .select("user_id, is_online, updated_at")
    .in("user_id", allUserIds);

  const availabilityMap = new Map((availabilityRows || []).map((r) => [r.user_id, r]));

  // 6. Fetch active drive registrations for these users
  // 6. Fetch active assignments (Drives + General Assignments)
  const { data: driveRegs } = await admin
    .from("drive_registrations")
    .select(
      `
      volunteer_id,
      attendance_status,
      drives:drive_id (
        id,
        title,
        status,
        event_date
      )
    `,
    )
    .in("volunteer_id", allUserIds)
    .eq("registration_status", "REGISTERED");

  const { data: generalAssignments } = await admin
    .from("member_assignments")
    .select(
      `
      id,
      assigned_to,
      assignment_type,
      status,
      scheduled_date,
      donations:donation_id ( title ),
      drives:drive_id ( title )
    `,
    )
    .in("assigned_to", allUserIds)
    .in("status", ["ASSIGNED", "IN_PROGRESS"]);

  const assignmentMap = new Map<string, MemberAvailabilityItem["activeAssignment"]>();

  for (const reg of driveRegs || []) {
    const drive = Array.isArray(reg.drives) ? reg.drives[0] : reg.drives;
    if (!drive) continue;
    if (drive.status !== "PUBLISHED" && drive.status !== "ONGOING") continue;
    if (drive.event_date < new Date().toISOString().slice(0, 10)) continue;
    if (!assignmentMap.has(reg.volunteer_id)) {
      assignmentMap.set(reg.volunteer_id, {
        id: drive.id,
        title: drive.title,
        status: drive.status,
        date: drive.event_date,
        detail: `Attendance: ${reg.attendance_status}`,
        isWorking: reg.attendance_status === "PRESENT",
      });
    }
  }

  for (const assign of generalAssignments || []) {
    if (!assignmentMap.has(assign.assigned_to)) {
      const donation = Array.isArray(assign.donations)
        ? assign.donations[0]
        : assign.donations;
      const drive = Array.isArray(assign.drives) ? assign.drives[0] : assign.drives;

      const title = donation?.title || drive?.title || assign.assignment_type;

      assignmentMap.set(assign.assigned_to, {
        id: assign.id,
        title: title,
        status: assign.status,
        date: assign.scheduled_date || new Date().toISOString().slice(0, 10),
        detail: `Type: ${assign.assignment_type}`,
        isWorking: assign.status === "IN_PROGRESS",
      });
    }
  }

  // 7. Fetch auth emails for formal members
  const { data: usersData } = await admin.auth.admin.listUsers();
  const emailMap = new Map((usersData?.users || []).map((u) => [u.id, u.email]));

  // 8. Build formal member items
  const formalItems: MemberAvailabilityItem[] = (ngoMembers || []).map((m) => {
    const profile = Array.isArray(m.profiles) ? m.profiles[0] : m.profiles;
    const avail = availabilityMap.get(m.user_id);
    const isOnline = avail?.is_online ?? false;
    const activeAssignment = assignmentMap.get(m.user_id) ?? null;

    return {
      userId: m.user_id,
      fullName: profile?.full_name || "Team Member",
      email: emailMap.get(m.user_id) || "—",
      role: m.role,
      isOnline,
      workingStatus: deriveWorkingStatus(isOnline, activeAssignment),
      activeAssignment: activeAssignment,
      skills: [],
      interests: [],
      availabilityUpdatedAt: avail?.updated_at ?? null,
    };
  });

  // Helper to read string arrays from profile_data / application
  const readStringArr = (source: unknown, key: string): string[] => {
    if (!source || typeof source !== "object") return [];
    const val = (source as Record<string, unknown>)[key];
    return Array.isArray(val)
      ? val.filter((v): v is string => typeof v === "string")
      : [];
  };

  // 9. Build volunteer items (skip if user_id already in formal list)
  const existingUserIds = new Set(formalUserIds);
  const volunteerItems: MemberAvailabilityItem[] = (volunteerRels || []).flatMap((r) => {
    const vp = Array.isArray(r.volunteer_profiles)
      ? r.volunteer_profiles[0]
      : r.volunteer_profiles;
    if (!vp?.user_id || existingUserIds.has(vp.user_id)) return [];

    const app = Array.isArray(r.volunteer_applications)
      ? r.volunteer_applications[0]
      : r.volunteer_applications;
    const avail = availabilityMap.get(vp.user_id);
    const isOnline = avail?.is_online ?? false;
    const activeAssignment = assignmentMap.get(vp.user_id) ?? null;

    const item: MemberAvailabilityItem = {
      userId: vp.user_id,
      fullName: vp.full_name || "Volunteer",
      email: vp.email || "—",
      role: "VOLUNTEER",
      isOnline,
      workingStatus: deriveWorkingStatus(isOnline, activeAssignment),
      activeAssignment: activeAssignment,
      skills: readStringArr(app, "skills"),
      interests: readStringArr(app, "interests"),
      availabilityUpdatedAt: avail?.updated_at ?? null,
    };
    return [item];
  });

  const members = [...formalItems, ...volunteerItems];

  // 10. Summary cards
  const summary: NgoMemberAvailabilitySummary = {
    totalMembers: members.length,
    onlineMembers: members.filter((m) => m.isOnline).length,
    availableMembers: members.filter((m) => m.workingStatus === "AVAILABLE").length,
    workingMembers: members.filter(
      (m) => m.workingStatus === "ASSIGNED" || m.workingStatus === "WORKING",
    ).length,
  };

  return { ngo: { id: ngo.id, name: ngo.name }, members, summary };
}
