import { type NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/response";
import { requireAuth } from "@/features/auth/services/auth.service";
import { updateAssignmentStatus } from "@/features/assignments/services/member-assignment.service";
import type { AssignmentStatus } from "@/features/assignments/types/assignment.types";
import { ValidationError } from "@/lib/errors";

export const runtime = "nodejs";

export async function PATCH(
  request: NextRequest,
  props: { params: Promise<{ id: string }> },
): Promise<Response> {
  try {
    const params = await props.params;
    const { supabase, user } = await requireAuth();

    const body = await request.json().catch(() => null);
    const validStatuses: AssignmentStatus[] = [
      "ASSIGNED",
      "IN_PROGRESS",
      "COMPLETED",
      "CANCELLED",
    ];

    if (!body || !validStatuses.includes(body.status)) {
      throw new ValidationError(
        "A valid status ('ASSIGNED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED') is required.",
      );
    }

    const result = await updateAssignmentStatus(
      supabase,
      params.id,
      body.status as AssignmentStatus,
      user.id,
      typeof body.notes === "string" ? body.notes.trim() : null,
    );

    return ok(result);
  } catch (error) {
    return handleApiError(error);
  }
}
