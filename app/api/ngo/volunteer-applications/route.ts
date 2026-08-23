import { type NextRequest } from "next/server";
import { requireNgoAdmin } from "@/features/auth/services/auth.service";
import {
  listNgoVolunteerApplications,
  type VolunteerApplicationStatus,
} from "@/features/volunteers/services/ngo-volunteer-review.service";
import { handleApiError, ok } from "@/lib/api/response";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const { supabase, ngo } = await requireNgoAdmin();
    const status = new URL(request.url).searchParams.get(
      "status",
    ) as VolunteerApplicationStatus | null;
    const applications = await listNgoVolunteerApplications(
      supabase,
      ngo.ngo.id,
      status || undefined,
    );
    return ok({ applications });
  } catch (error) {
    return handleApiError(error);
  }
}
