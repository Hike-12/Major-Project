import { type NextRequest } from "next/server";
import { requireNgoAdmin } from "@/features/auth/services/auth.service";
import { updateDriveStatus } from "@/features/drives";
import { updateDriveStatusSchema } from "@/features/drives/schemas";
import { parseBody } from "@/lib/api/validation";
import { handleApiError, ok } from "@/lib/api/response";

export const runtime = "nodejs";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { user, ngo } = await requireNgoAdmin();
    const { id } = await context.params;
    const input = await parseBody(updateDriveStatusSchema, request);
    return ok(await updateDriveStatus(ngo.ngo.id, user.id, id, input.status));
  } catch (error) {
    return handleApiError(error);
  }
}
