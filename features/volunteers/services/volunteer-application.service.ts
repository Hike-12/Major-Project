import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import { AppError, ConflictError, NotFoundError } from "@/lib/errors";
import type { SoloVolunteerApplicationInput } from "../schemas/solo-application.schema";

type ServerClient = SupabaseClient<Database>;

export async function submitSoloVolunteerApplication(
  client: ServerClient,
  applicantUserId: string,
  input: SoloVolunteerApplicationInput,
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
    .from("volunteer_applications")
    .insert({
      applicant_user_id: applicantUserId,
      ngo_id: input.ngoId,
      full_name: input.fullName,
      email: input.email,
      phone: input.phone,
      city: input.city,
      state_region: input.stateRegion,
      country: input.country,
      date_of_birth: input.dateOfBirth || null,
      gender: input.gender || null,
      profile_photo_path: input.profilePhotoPath || null,
      education_level: input.educationLevel,
      field_of_study: input.fieldOfStudy || null,
      institution_name: input.institutionName || null,
      currently_studying: input.currentlyStudying,
      current_course: input.currentCourse || null,
      occupation: input.occupation,
      organization_name: input.organizationName || null,
      years_of_experience: input.yearsOfExperience ?? null,
      languages: input.languages,
      certifications: input.certifications,
      previous_volunteering: input.previousVolunteering,
      previous_organization_name: input.previousOrganizationName || null,
      previous_role: input.previousRole || null,
      previous_duration: input.previousDuration || null,
      previous_responsibilities: input.previousResponsibilities || null,
      skills: input.skills,
      interests: input.interests,
      motivation: input.motivation,
      frequency: input.frequency,
      preferred_days: input.preferredDays,
      preferred_times: input.preferredTimes,
      volunteering_mode: input.volunteeringMode,
      commitment: input.commitment,
      duration_value: input.durationValue,
      duration_unit: input.durationUnit,
      confirms_accuracy: input.confirmsAccuracy,
      agrees_to_guidelines: input.agreesToGuidelines,
      understands_review: input.understandsReview,
    })
    .select("id, ngo_id, application_type, status, created_at")
    .single();

  if (error?.code === "23505") {
    throw new ConflictError("You already have an open application for this NGO.");
  }
  if (error || !application) {
    throw new AppError(
      "DATABASE_ERROR",
      error?.message || "Failed to submit application.",
      500,
    );
  }

  return application;
}
