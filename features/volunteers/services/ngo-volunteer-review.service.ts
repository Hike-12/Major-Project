import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import { AppError } from "@/lib/errors";

type ServerClient = SupabaseClient<Database>;
export type VolunteerApplicationStatus =
  Database["public"]["Tables"]["volunteer_applications"]["Row"]["status"];

export async function listNgoVolunteerApplications(
  client: ServerClient,
  ngoId: string,
  status?: VolunteerApplicationStatus,
) {
  let query = client
    .from("volunteer_applications")
    .select("*")
    .eq("ngo_id", ngoId)
    .order("created_at", { ascending: false });

  if (status) query = query.eq("status", status);

  const { data, error } = await query;
  if (error) throw new AppError("DATABASE_ERROR", error.message, 500);
  return data ?? [];
}

export async function reviewSoloVolunteerApplication(
  client: ServerClient,
  applicationId: string,
  decision: "APPROVED" | "REJECTED" | "CHANGES_REQUESTED",
  reviewNotes?: string,
) {
  const { data, error } = await client.rpc("review_solo_volunteer_application", {
    p_application_id: applicationId,
    p_decision: decision,
    p_review_notes: reviewNotes?.trim() || undefined,
  });

  if (error) {
    const status = error.code === "42501" ? 403 : error.code === "P0001" ? 409 : 500;
    throw new AppError(
      status === 403 ? "FORBIDDEN" : status === 409 ? "CONFLICT" : "DATABASE_ERROR",
      error.message,
      status,
    );
  }
  return data;
}
