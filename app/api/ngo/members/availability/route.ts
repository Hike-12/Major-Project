/**
 * /api/ngo/members/availability
 *
 * GET — Return rich availability data for all members of the requester's NGO.
 *       Requires the caller to be a verified NGO member.
 *       NGO Admin flag is passed to the client for conditional UI rendering.
 */
import { handleApiError, ok } from "@/lib/api/response";
import { requireNgoUser, isNgoAdmin } from "@/features/auth/services/auth.service";
import { getNgoMemberAvailability } from "@/features/availability/services/availability.service";

export const runtime = "nodejs";

export async function GET(): Promise<Response> {
  try {
    const { ngo } = await requireNgoUser();
    const data = await getNgoMemberAvailability(ngo.ngo.id);

    return ok({
      ...data,
      isAdmin: isNgoAdmin(ngo.membership),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
