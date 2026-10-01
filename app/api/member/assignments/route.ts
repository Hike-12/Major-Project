import { handleApiError, ok } from "@/lib/api/response";
import { requireAuth } from "@/features/auth/services/auth.service";
import { listMemberAssignments } from "@/features/assignments/services/member-assignment.service";

export const runtime = "nodejs";

export async function GET(): Promise<Response> {
  try {
    const { user } = await requireAuth();
    const assignments = await listMemberAssignments(user.id);
    return ok(assignments);
  } catch (error) {
    return handleApiError(error);
  }
}
