import { type NextRequest } from "next/server";
import { requireNgoAdmin } from "@/features/auth/services/auth.service";
import { updateAttendance } from "@/features/drives";
import { attendanceSchema } from "@/features/drives/schemas";
import { parseBody } from "@/lib/api/validation";
import { handleApiError, ok } from "@/lib/api/response";

export const runtime = "nodejs";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ registrationId: string }> },
) {
  try {
    const { user, ngo } = await requireNgoAdmin();
    const { registrationId } = await context.params;
    const input = await parseBody(attendanceSchema, request);
    return ok(await updateAttendance(ngo.ngo.id, user.id, registrationId, input));
  } catch (error) {
    return handleApiError(error);
  }
}
