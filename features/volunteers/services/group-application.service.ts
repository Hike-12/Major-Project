import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import { AppError, ConflictError, NotFoundError } from "@/lib/errors";
import type { GroupVolunteerApplicationInput } from "../schemas/group-application.schema";

type ServerClient = SupabaseClient<Database>;

export type GroupApplicationStatus =
  Database["public"]["Tables"]["volunteer_group_applications"]["Row"]["status"];

export async function listNgoGroupApplications(
  client: ServerClient,
  ngoId: string,
  status?: GroupApplicationStatus,
) {
  let query = client
    .from("volunteer_group_applications")
    .select("*")
    .eq("ngo_id", ngoId)
    .order("created_at", { ascending: false });
  if (status) query = query.eq("status", status);
  const { data, error } = await query;
  if (error) throw new AppError("DATABASE_ERROR", error.message, 500);
  return data ?? [];
}

export async function reviewGroupVolunteerApplication(
  client: ServerClient,
  applicationId: string,
  decision: "APPROVED" | "REJECTED" | "CHANGES_REQUESTED",
  reviewNotes?: string,
) {
  const { data, error } = await client.rpc("review_group_volunteer_application", {
    p_application_id: applicationId,
    p_decision: decision,
    p_review_notes: reviewNotes?.trim() || undefined,
  });
  if (error) {
    const statusCode = error.code === "42501" ? 403 : error.code === "P0001" ? 409 : 500;
    throw new AppError(
      statusCode === 403
        ? "FORBIDDEN"
        : statusCode === 409
          ? "CONFLICT"
          : "DATABASE_ERROR",
      error.message,
      statusCode,
    );
  }
  return data;
}

export async function submitGroupVolunteerApplication(
  client: ServerClient,
  submittedBy: string,
  input: GroupVolunteerApplicationInput,
) {
  const { data: ngo, error: ngoError } = await client
    .from("ngos")
    .select("id")
    .eq("id", input.ngoId)
    .eq("verification_status", "VERIFIED")
    .maybeSingle();

  if (ngoError) throw new AppError("DATABASE_ERROR", ngoError.message, 500);
  if (!ngo)
    throw new NotFoundError("The selected NGO is not available for applications.");

  const { data: application, error } = await client
    .from("volunteer_group_applications")
    .insert({
      submitted_by: submittedBy,
      ngo_id: input.ngoId,
      status: "PENDING",
      group_name: input.groupName,
      group_type: input.groupType,
      group_size: input.groupSize,
      city: input.city,
      description: input.description,
      group_logo_path: input.groupLogoPath || null,
      coordinator_full_name: input.coordinatorFullName,
      coordinator_email: input.coordinatorEmail,
      coordinator_phone: input.coordinatorPhone,
      coordinator_role: input.coordinatorRole,
      coordinator_communication_preference: input.coordinatorCommunicationPreference,
      purpose: input.purpose,
      main_activities: input.mainActivities,
      duration_existing: input.durationExisting,
      previous_volunteering: input.previousVolunteering,
      previous_organization: input.previousOrganization || null,
      previous_activity_type: input.previousActivityType || null,
      previous_duration: input.previousDuration || null,
      previous_description: input.previousDescription || null,
      skills: input.skills,
      interests: input.interests,
      motivation: input.motivation,
      members: input.members,
      preferred_days: input.preferredDays,
      preferred_times: input.preferredTimes,
      volunteering_mode: input.volunteeringMode,
      commitment: input.commitment,
      duration_value: input.durationValue,
      duration_unit: input.durationUnit,
      confirms_authority: input.confirmsAuthority,
      confirms_accuracy: input.confirmsAccuracy,
      agrees_to_guidelines: input.agreesToGuidelines,
    })
    .select("id, ngo_id, status, group_name, group_size, created_at")
    .single();

  if (error?.code === "23505") {
    throw new ConflictError("You already have an open group application for this NGO.");
  }
  if (error || !application) {
    throw new AppError(
      "DATABASE_ERROR",
      error?.message || "Failed to submit group application.",
      500,
    );
  }

  return application;
}
