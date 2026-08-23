import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import { AppError, ConflictError, NotFoundError } from "@/lib/errors";
import { AUDIT_ACTIONS, AUDIT_ENTITY_TYPES, recordAuditEvent } from "@/features/audit";
import type { Database } from "@/lib/database.types";
import type { AttendanceInput, CreateDriveInput } from "../schemas";
import type { DriveDetail, DriveRegistrationRow, DriveRow, DriveSummary } from "../types";

type ServerClient = SupabaseClient<Database>;

function distanceKm(aLat: number, aLon: number, bLat: number, bLon: number): number {
  const radians = (value: number): number => (value * Math.PI) / 180;
  const lat = radians(bLat - aLat);
  const lon = radians(bLon - aLon);
  const a =
    Math.sin(lat / 2) ** 2 +
    Math.cos(radians(aLat)) * Math.cos(radians(bLat)) * Math.sin(lon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

async function decorateDrives(
  rows: DriveRow[],
  volunteerLocation?: { latitude: number; longitude: number },
): Promise<DriveSummary[]> {
  const admin = createAdminClient();
  const ngoIds = [...new Set(rows.map((row) => row.ngo_id))];
  const { data: ngos, error: ngoError } = await admin
    .from("ngos")
    .select("id, name")
    .in("id", ngoIds);
  if (ngoError) throw new AppError("DATABASE_ERROR", ngoError.message, 500);
  const names = new Map((ngos || []).map((ngo) => [ngo.id, ngo.name]));
  return Promise.all(
    rows.map(async (row) => {
      const { count, error } = await admin
        .from("drive_registrations")
        .select("id", { count: "exact", head: true })
        .eq("drive_id", row.id)
        .eq("registration_status", "REGISTERED");
      if (error) throw new AppError("DATABASE_ERROR", error.message, 500);
      return {
        ...row,
        ngo_name: names.get(row.ngo_id) || "Verified NGO",
        registered_count: count || 0,
        distance_km: volunteerLocation
          ? distanceKm(
              volunteerLocation.latitude,
              volunteerLocation.longitude,
              row.latitude,
              row.longitude,
            )
          : null,
      };
    }),
  );
}

export async function listPublishedDrives(filters: {
  category?: string;
  from?: string;
  to?: string;
  latitude?: number;
  longitude?: number;
}): Promise<DriveSummary[]> {
  const admin = createAdminClient();
  let query = admin
    .from("drives")
    .select("*")
    .eq("status", "PUBLISHED")
    .order("event_date")
    .order("start_time");
  if (filters.category) query = query.eq("category", filters.category as never);
  if (filters.from) query = query.gte("event_date", filters.from);
  if (filters.to) query = query.lte("event_date", filters.to);
  const { data, error } = await query;
  if (error) throw new AppError("DATABASE_ERROR", error.message, 500);
  const result = await decorateDrives(
    data || [],
    filters.latitude !== undefined && filters.longitude !== undefined
      ? { latitude: filters.latitude, longitude: filters.longitude }
      : undefined,
  );
  return result.sort(
    (a, b) => (a.distance_km ?? Number.MAX_VALUE) - (b.distance_km ?? Number.MAX_VALUE),
  );
}

export async function getDrive(id: string, volunteerId?: string): Promise<DriveDetail> {
  const admin = createAdminClient();
  const { data: row, error } = await admin
    .from("drives")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new AppError("DATABASE_ERROR", error.message, 500);
  if (!row || row.status === "DRAFT") throw new NotFoundError("Drive not found.");
  const [summary] = await decorateDrives([row]);
  let registration: DriveRegistrationRow | null = null;
  if (volunteerId) {
    const { data } = await admin
      .from("drive_registrations")
      .select("*")
      .eq("drive_id", id)
      .eq("volunteer_id", volunteerId)
      .maybeSingle();
    registration = data;
  }
  return { ...summary, registration };
}

export async function listMyDrives(volunteerId: string) {
  const admin = createAdminClient();
  const { data: registrations, error } = await admin
    .from("drive_registrations")
    .select("*")
    .eq("volunteer_id", volunteerId)
    .order("registered_at", { ascending: false });
  if (error) throw new AppError("DATABASE_ERROR", error.message, 500);
  const driveIds = (registrations || []).map((item) => item.drive_id);
  if (!driveIds.length) return [];
  const { data: drives, error: driveError } = await admin
    .from("drives")
    .select("*")
    .in("id", driveIds)
    .order("event_date");
  if (driveError) throw new AppError("DATABASE_ERROR", driveError.message, 500);
  const summaries = await decorateDrives(drives || []);
  const byId = new Map(summaries.map((drive) => [drive.id, drive]));
  return (registrations || []).map((registration) => ({
    ...registration,
    drive: byId.get(registration.drive_id),
  }));
}

export async function getVolunteerDriveStats(volunteerId: string) {
  const registrations = await listMyDrives(volunteerId);
  const completed = registrations.filter((item) => item.drive?.status === "COMPLETED");
  return {
    drivesParticipated: completed.filter((item) => item.attendance_status === "PRESENT")
      .length,
    completedActivities: completed.length,
    totalVolunteerHours: completed.reduce(
      (total, item) => total + Number(item.volunteer_hours || 0),
      0,
    ),
    communitiesServed: new Set(
      completed.map((item) => item.drive?.ngo_id).filter(Boolean),
    ).size,
    activeDrives: registrations.filter(
      (item) =>
        item.registration_status === "REGISTERED" && item.drive?.status !== "COMPLETED",
    ).length,
  };
}

export async function createDrive(
  ngoId: string,
  actorUserId: string,
  input: CreateDriveInput,
): Promise<DriveRow> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("drives")
    .insert({
      ngo_id: ngoId,
      created_by: actorUserId,
      title: input.title,
      category: input.category,
      description: input.description,
      cover_image: input.coverImage || null,
      location_name: input.locationName,
      address: input.address,
      latitude: input.latitude,
      longitude: input.longitude,
      event_date: input.eventDate,
      start_time: input.startTime,
      end_time: input.endTime,
      registration_deadline: input.registrationDeadline,
      max_volunteers: input.maxVolunteers,
      min_volunteers: input.minVolunteers,
      required_skills: input.requiredSkills,
      age_requirement: input.ageRequirement || null,
      volunteer_requirements: input.volunteerRequirements || null,
      equipment_provided: input.equipmentProvided || null,
      special_instructions: input.specialInstructions || null,
      status: input.status,
    })
    .select()
    .single();
  if (error || !data)
    throw new AppError(
      "DATABASE_ERROR",
      error?.message || "Drive could not be created.",
      500,
    );
  await recordAuditEvent({
    actorUserId,
    organizationId: ngoId,
    action: AUDIT_ACTIONS.DRIVE_CREATED,
    entityType: AUDIT_ENTITY_TYPES.DRIVE,
    entityId: data.id,
    metadata: { title: data.title, status: data.status },
  });
  return data;
}

export async function updateDriveStatus(
  ngoId: string,
  actorUserId: string,
  driveId: string,
  status: Database["public"]["Enums"]["drive_status"],
): Promise<DriveRow> {
  const admin = createAdminClient();
  const { data: existing } = await admin
    .from("drives")
    .select("*")
    .eq("id", driveId)
    .eq("ngo_id", ngoId)
    .maybeSingle();
  if (!existing) throw new NotFoundError("Drive not found.");
  const { data, error } = await admin
    .from("drives")
    .update({ status })
    .eq("id", driveId)
    .eq("ngo_id", ngoId)
    .select()
    .single();
  if (error || !data)
    throw new AppError(
      "DATABASE_ERROR",
      error?.message || "Drive status could not be updated.",
      500,
    );
  await recordAuditEvent({
    actorUserId,
    organizationId: ngoId,
    action: AUDIT_ACTIONS.DRIVE_STATUS_UPDATED,
    entityType: AUDIT_ENTITY_TYPES.DRIVE,
    entityId: driveId,
    metadata: { previousStatus: existing.status, newStatus: status },
  });
  return data;
}

export async function registerForDrive(
  client: ServerClient,
  driveId: string,
  actorUserId: string,
) {
  const { data, error } = await client.rpc("register_for_drive", { p_drive_id: driveId });
  if (error) {
    if (error.message.includes("already registered"))
      throw new ConflictError(error.message);
    throw new AppError("VALIDATION_ERROR", error.message, 400);
  }
  const result = data as { id?: string; drive_id?: string };
  if (!result?.id || !result.drive_id) {
    throw new AppError("DATABASE_ERROR", "Drive registration was not persisted.", 500);
  }
  await recordAuditEvent({
    actorUserId,
    action: AUDIT_ACTIONS.DRIVE_REGISTRATION_CREATED,
    entityType: AUDIT_ENTITY_TYPES.DRIVE_REGISTRATION,
    entityId: result.id || null,
    metadata: { driveId },
  });
  return data;
}

export async function cancelDriveRegistration(
  client: ServerClient,
  driveId: string,
  actorUserId: string,
) {
  const { data, error } = await client.rpc("cancel_drive_registration", {
    p_drive_id: driveId,
  });
  if (error) throw new AppError("VALIDATION_ERROR", error.message, 400);
  await recordAuditEvent({
    actorUserId,
    action: AUDIT_ACTIONS.DRIVE_REGISTRATION_CANCELLED,
    entityType: AUDIT_ENTITY_TYPES.DRIVE_REGISTRATION,
    entityId: driveId,
    metadata: { driveId },
  });
  return data;
}

export async function listNgoDrives(ngoId: string): Promise<DriveSummary[]> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("drives")
    .select("*")
    .eq("ngo_id", ngoId)
    .order("event_date", { ascending: false });
  if (error) throw new AppError("DATABASE_ERROR", error.message, 500);
  return decorateDrives(data || []);
}

export async function listDriveRegistrations(ngoId: string, driveId: string) {
  const admin = createAdminClient();
  const { data: drive } = await admin
    .from("drives")
    .select("id")
    .eq("id", driveId)
    .eq("ngo_id", ngoId)
    .maybeSingle();
  if (!drive) throw new NotFoundError("Drive not found.");
  const { data, error } = await admin
    .from("drive_registrations")
    .select("*")
    .eq("drive_id", driveId)
    .eq("registration_status", "REGISTERED")
    .order("registered_at");
  if (error) throw new AppError("DATABASE_ERROR", error.message, 500);
  const volunteerIds = (data || []).map((registration) => registration.volunteer_id);
  const { data: profiles, error: profileError } = volunteerIds.length
    ? await admin.from("profiles").select("id, full_name").in("id", volunteerIds)
    : { data: [], error: null };
  if (profileError) throw new AppError("DATABASE_ERROR", profileError.message, 500);
  const names = new Map(
    (profiles || []).map((profile) => [profile.id, profile.full_name]),
  );
  return (data || []).map((registration) => ({
    ...registration,
    volunteer_name: names.get(registration.volunteer_id) || "Volunteer",
  }));
}

export async function updateAttendance(
  ngoId: string,
  actorUserId: string,
  registrationId: string,
  input: AttendanceInput,
) {
  const admin = createAdminClient();
  const { data: registration } = await admin
    .from("drive_registrations")
    .select("*")
    .eq("id", registrationId)
    .maybeSingle();
  if (!registration) throw new NotFoundError("Registration not found.");
  const { data: drive } = await admin
    .from("drives")
    .select("id")
    .eq("id", registration.drive_id)
    .eq("ngo_id", ngoId)
    .maybeSingle();
  if (!drive) throw new NotFoundError("Registration not found.");
  const { data, error } = await admin
    .from("drive_registrations")
    .update({
      attendance_status: input.attendanceStatus,
      volunteer_hours: input.volunteerHours,
    })
    .eq("id", registrationId)
    .select()
    .single();
  if (error || !data)
    throw new AppError(
      "DATABASE_ERROR",
      error?.message || "Attendance could not be updated.",
      500,
    );
  await recordAuditEvent({
    actorUserId,
    organizationId: ngoId,
    action: AUDIT_ACTIONS.DRIVE_ATTENDANCE_UPDATED,
    entityType: AUDIT_ENTITY_TYPES.DRIVE_REGISTRATION,
    entityId: registrationId,
    metadata: {
      attendanceStatus: input.attendanceStatus,
      volunteerHours: input.volunteerHours,
    },
  });
  return data;
}
