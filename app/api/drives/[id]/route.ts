import { requireAuth } from "@/features/auth/services/auth.service";
import { getDrive } from "@/features/drives";
import { handleApiError, ok } from "@/lib/api/response";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { user } = await requireAuth();
    const { id } = await context.params;
    return ok(await getDrive(id, user.id));
  } catch (error) {
    return handleApiError(error);
  }
}
