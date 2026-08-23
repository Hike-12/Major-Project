import { requireNgoAdmin } from "@/features/auth/services/auth.service";
import { listDriveRegistrations } from "@/features/drives";
import { handleApiError, ok } from "@/lib/api/response";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { ngo } = await requireNgoAdmin();
    const { id } = await context.params;
    return ok(await listDriveRegistrations(ngo.ngo.id, id));
  } catch (error) {
    return handleApiError(error);
  }
}
