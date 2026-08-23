import { requireAuth } from "@/features/auth/services/auth.service";
import { getVolunteerDriveStats } from "@/features/drives";
import { handleApiError, ok } from "@/lib/api/response";

export const runtime = "nodejs";

export async function GET() {
  try {
    const { user } = await requireAuth();
    return ok(await getVolunteerDriveStats(user.id));
  } catch (error) {
    return handleApiError(error);
  }
}
