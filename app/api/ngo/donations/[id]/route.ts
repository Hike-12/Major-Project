import { handleApiError, ok } from "@/lib/api/response";
import { requireVerifiedNgoUser } from "@/features/auth/services/auth.service";
import { getNearbyDonation } from "@/features/donations/services/donation.service";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { ngo } = await requireVerifiedNgoUser();
    const { id } = await context.params;
    return ok(await getNearbyDonation(ngo.ngo.id, id));
  } catch (error) {
    return handleApiError(error);
  }
}
