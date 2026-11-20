import { handleApiError, ok } from "@/lib/api/response";
import { requireVerifiedNgoUser } from "@/features/auth/services/auth.service";
import { listNearbyDonations } from "@/features/donations/services/donation.service";

export const runtime = "nodejs";

export async function GET() {
  try {
    const { ngo } = await requireVerifiedNgoUser();
    return ok(await listNearbyDonations(ngo.ngo.id));
  } catch (error) {
    return handleApiError(error);
  }
}
