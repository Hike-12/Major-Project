import { handleApiError, ok } from "@/lib/api/response";
import { requirePlatformAdmin } from "@/features/auth/services/auth.service";
import { listAllDonations } from "@/features/donations/services/donation.service";

export const runtime = "nodejs";

export async function GET() {
  try {
    await requirePlatformAdmin();
    return ok(await listAllDonations());
  } catch (error) {
    return handleApiError(error);
  }
}
