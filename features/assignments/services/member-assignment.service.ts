import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Database } from "@/lib/database.types";
import {
  AppError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "@/lib/errors";
import { AUDIT_ACTIONS, AUDIT_ENTITY_TYPES, recordAuditEvent } from "@/features/audit";
import type { AssignmentStatus, MemberAssignmentDetail } from "../types/assignment.types";

type ServerClient = SupabaseClient<Database>;

export interface AssignCollectorResult {
  assignment_id: string;
  donation_id: string;
  assigned_to: string;
  assigned_by: string;
  ngo_id: string;
  status: string;
  created_at: string;
}

export interface AssignDriveVolunteersResult {
  drive_id: string;
  assigned_count: number;
  assignment_ids: string[];
}

/**
 * Assign an eligible NGO member/volunteer to collect a claimed donation.
 */
export async function assignDonationCollector(
  client: ServerClient,
  donationId: string,
  memberUserId: string,
  actorUserId: string,
  notes?: string | null,
): Promise<AssignCollectorResult> {
  const { data, error } = await client.rpc("assign_donation_collector", {
    p_donation_id: donationId,
    p_member_user_id: memberUserId,
    p_notes: notes || undefined,
  });

  if (error) {
    const msg = error.message;
    if (
      error.code === "42501" ||
      msg.includes("Only NGO Admins") ||
      msg.includes("not an active member")
    ) {
      throw new ForbiddenError(msg);
    }
    if (error.code === "23505" || msg.includes("already has an active collector")) {
      throw new ConflictError(msg);
    }
    if (
      error.code === "P0001" ||
      msg.includes("offline") ||
      msg.includes("status must be CLAIMED")
    ) {
      throw new ValidationError(msg);
    }
    if (error.code === "P0002" || msg.includes("not found")) {
      throw new NotFoundError(msg);
    }
    throw new AppError("ASSIGNMENT_ERROR", msg, 400);
  }

  const result = data as unknown as AssignCollectorResult;
  if (!result?.assignment_id) {
    throw new AppError(
      "DATABASE_ERROR",
      "Donation collector assignment could not be saved.",
      500,
    );
  }

  // Audit log
  await recordAuditEvent({
    actorUserId,
    organizationId: result.ngo_id,
    action: AUDIT_ACTIONS.MEMBER_ASSIGNMENT_CREATED,
    entityType: AUDIT_ENTITY_TYPES.MEMBER_ASSIGNMENT,
    entityId: result.assignment_id,
    metadata: {
      donationId,
      assignedTo: memberUserId,
      assignmentType: "DONATION_COLLECTION",
      notes: notes || null,
    },
  });

  return result;
}

/**
 * Assign eligible volunteers to an NGO drive/task.
 */
export async function assignDriveVolunteers(
  client: ServerClient,
  driveId: string,
  volunteerUserIds: string[],
  actorUserId: string,
  notes?: string | null,
): Promise<AssignDriveVolunteersResult> {
  if (!volunteerUserIds || volunteerUserIds.length === 0) {
    throw new ValidationError("At least one volunteer must be selected.");
  }

  const { data, error } = await client.rpc("assign_drive_volunteers", {
    p_drive_id: driveId,
    p_volunteer_user_ids: volunteerUserIds,
    p_notes: notes || undefined,
  });

  if (error) {
    const msg = error.message;
    if (error.code === "42501" || msg.includes("Only NGO Admins")) {
      throw new ForbiddenError(msg);
    }
    if (error.code === "P0001") {
      throw new ValidationError(msg);
    }
    if (error.code === "P0002" || msg.includes("not found")) {
      throw new NotFoundError(msg);
    }
    throw new AppError("ASSIGNMENT_ERROR", msg, 400);
  }

  const result = data as unknown as AssignDriveVolunteersResult;

  const admin = createAdminClient();
  const { data: drive } = await admin
    .from("drives")
    .select("ngo_id, title")
    .eq("id", driveId)
    .maybeSingle();

  // Audit log
  await recordAuditEvent({
    actorUserId,
    organizationId: drive?.ngo_id || null,
    action: AUDIT_ACTIONS.MEMBER_ASSIGNMENT_CREATED,
    entityType: AUDIT_ENTITY_TYPES.MEMBER_ASSIGNMENT,
    entityId: driveId,
    metadata: {
      driveId,
      driveTitle: drive?.title,
      assignedCount: result?.assigned_count || 0,
      volunteerUserIds,
      assignmentType: "DRIVE_TASK",
    },
  });

  return result;
}

/**
 * Update assignment status (e.g. ASSIGNED -> IN_PROGRESS -> COMPLETED).
 */
export async function updateAssignmentStatus(
  client: ServerClient,
  assignmentId: string,
  status: AssignmentStatus,
  actorUserId: string,
  notes?: string | null,
) {
  const { data, error } = await client.rpc("update_member_assignment_status", {
    p_assignment_id: assignmentId,
    p_status: status,
    p_notes: notes || undefined,
  });

  if (error) {
    const msg = error.message;
    if (error.code === "42501" || msg.includes("permission")) {
      throw new ForbiddenError(msg);
    }
    if (error.code === "P0002" || msg.includes("not found")) {
      throw new NotFoundError(msg);
    }
    if (error.code === "22023" || msg.includes("Invalid status")) {
      throw new ValidationError(msg);
    }
    throw new AppError("UPDATE_ERROR", msg, 400);
  }

  // Audit log
  await recordAuditEvent({
    actorUserId,
    action: AUDIT_ACTIONS.MEMBER_ASSIGNMENT_STATUS_UPDATED,
    entityType: AUDIT_ENTITY_TYPES.MEMBER_ASSIGNMENT,
    entityId: assignmentId,
    metadata: {
      newStatus: status,
      notes: notes || null,
    },
  });

  return data;
}

/**
 * List assignments for the currently authenticated member.
 */
export async function listMemberAssignments(
  userId: string,
): Promise<MemberAssignmentDetail[]> {
  const admin = createAdminClient();

  const { data, error } = await admin
    .from("member_assignments")
    .select(
      `
      *,
      assigned_by_profile:profiles!member_assignments_assigned_by_fkey (
        id,
        full_name
      ),
      donation:donations (
        id,
        title,
        donation_type,
        quantity,
        unit,
        address,
        latitude,
        longitude,
        available_from,
        available_until,
        special_instructions
      ),
      drive:drives (
        id,
        title,
        category,
        location_name,
        address,
        event_date,
        start_time,
        end_time,
        status
      )
    `,
    )
    .eq("assigned_to", userId)
    .order("created_at", { ascending: false });

  if (error) {
    throw new AppError("DATABASE_ERROR", error.message, 500);
  }

  return (data || []) as unknown as MemberAssignmentDetail[];
}

/**
 * List all assignments for an NGO (Admin view).
 */
export async function listNgoAssignments(
  ngoId: string,
): Promise<MemberAssignmentDetail[]> {
  const admin = createAdminClient();

  const { data, error } = await admin
    .from("member_assignments")
    .select(
      `
      *,
      assigned_to_profile:profiles!member_assignments_assigned_to_fkey (
        id,
        full_name
      ),
      assigned_by_profile:profiles!member_assignments_assigned_by_fkey (
        id,
        full_name
      ),
      donation:donations (
        id,
        title,
        donation_type,
        quantity,
        unit,
        address,
        latitude,
        longitude,
        available_from,
        available_until,
        special_instructions
      ),
      drive:drives (
        id,
        title,
        category,
        location_name,
        address,
        event_date,
        start_time,
        end_time,
        status
      )
    `,
    )
    .eq("ngo_id", ngoId)
    .order("created_at", { ascending: false });

  if (error) {
    throw new AppError("DATABASE_ERROR", error.message, 500);
  }

  return (data || []) as unknown as MemberAssignmentDetail[];
}

/**
 * Get active assignment for a donation.
 */
export async function getDonationActiveAssignment(
  donationId: string,
): Promise<MemberAssignmentDetail | null> {
  const admin = createAdminClient();

  const { data, error } = await admin
    .from("member_assignments")
    .select(
      `
      *,
      assigned_to_profile:profiles!member_assignments_assigned_to_fkey (
        id,
        full_name
      )
    `,
    )
    .eq("donation_id", donationId)
    .in("status", ["ASSIGNED", "IN_PROGRESS"])
    .maybeSingle();

  if (error) return null;
  return data as unknown as MemberAssignmentDetail | null;
}
