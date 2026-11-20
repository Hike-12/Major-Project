import { handleApiError, ok } from "@/lib/api/response";
import { requireVerifiedNgoUser } from "@/features/auth/services/auth.service";
import { listNgoClaims } from "@/features/donations/services/donation-claim.service";

export const runtime = "nodejs";

export async function GET() {
  try {
    const { ngo } = await requireVerifiedNgoUser();
    const claims = await listNgoClaims(ngo.ngo.id);
    return ok(claims);
  } catch (error) {
    return handleApiError(error);
  }
}
