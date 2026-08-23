import { type NextRequest } from "next/server";
import { z } from "zod";
import { requireNgoAdmin } from "@/features/auth/services/auth.service";
import { reviewGroupVolunteerApplication } from "@/features/volunteers/services/group-application.service";
import { parseBody } from "@/lib/api/validation";
import { handleApiError, ok } from "@/lib/api/response";

const ReviewSchema = z.object({
  decision: z.enum(["APPROVED", "REJECTED", "CHANGES_REQUESTED"]),
  reviewNotes: z.string().trim().max(2000).optional(),
});

export const runtime = "nodejs";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { supabase } = await requireNgoAdmin();
    const { id } = await context.params;
    const payload = await parseBody(ReviewSchema, request);
    const result = await reviewGroupVolunteerApplication(
      supabase,
      id,
      payload.decision,
      payload.reviewNotes,
    );
    return ok(result);
  } catch (error) {
    return handleApiError(error);
  }
}
