import { type NextRequest } from "next/server";
import { requireNgoAdmin } from "@/features/auth/services/auth.service";
import {
  listNgoGroupApplications,
  type GroupApplicationStatus,
} from "@/features/volunteers/services/group-application.service";
import { handleApiError, ok } from "@/lib/api/response";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const { supabase, ngo } = await requireNgoAdmin();
    const status = new URL(request.url).searchParams.get(
      "status",
    ) as GroupApplicationStatus | null;
    const applications = await listNgoGroupApplications(
      supabase,
      ngo.ngo.id,
      status || undefined,
    );
    return ok({ applications });
  } catch (error) {
    return handleApiError(error);
  }
}
