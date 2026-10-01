import { type NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/response";
import { requireVerifiedNgoAdmin } from "@/features/auth/services/auth.service";
import { assignDonationCollector } from "@/features/assignments/services/member-assignment.service";
import { ValidationError } from "@/lib/errors";

export const runtime = "nodejs";

export async function POST(
  request: NextRequest,
  props: { params: Promise<{ id: string }> },
): Promise<Response> {
  try {
    const params = await props.params;
    const { supabase, user } = await requireVerifiedNgoAdmin();

    const body = await request.json().catch(() => null);
    if (!body || typeof body.memberUserId !== "string" || !body.memberUserId.trim()) {
      throw new ValidationError("A valid memberUserId is required.");
    }

    const result = await assignDonationCollector(
      supabase,
      params.id,
      body.memberUserId.trim(),
      user.id,
      typeof body.notes === "string" ? body.notes.trim() : null,
    );

    return ok(result);
  } catch (error) {
    return handleApiError(error);
  }
}
