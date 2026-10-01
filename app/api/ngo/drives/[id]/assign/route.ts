import { type NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/response";
import { requireVerifiedNgoAdmin } from "@/features/auth/services/auth.service";
import { assignDriveVolunteers } from "@/features/assignments/services/member-assignment.service";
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
    if (
      !body ||
      !Array.isArray(body.volunteerUserIds) ||
      body.volunteerUserIds.length === 0
    ) {
      throw new ValidationError(
        "An array of volunteerUserIds with at least one ID is required.",
      );
    }

    const result = await assignDriveVolunteers(
      supabase,
      params.id,
      body.volunteerUserIds as string[],
      user.id,
      typeof body.notes === "string" ? body.notes.trim() : null,
    );

    return ok(result);
  } catch (error) {
    return handleApiError(error);
  }
}
