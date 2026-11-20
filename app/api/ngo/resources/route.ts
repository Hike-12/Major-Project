import { handleApiError, ok } from "@/lib/api/response";
import { requireVerifiedNgoUser } from "@/features/auth/services/auth.service";
import { listNgoResources } from "@/features/donations/services/donation-claim.service";

export const runtime = "nodejs";

export async function GET() {
  try {
    const { ngo } = await requireVerifiedNgoUser();
    const resources = await listNgoResources(ngo.ngo.id);
    return ok(resources);
  } catch (error) {
    return handleApiError(error);
  }
}
