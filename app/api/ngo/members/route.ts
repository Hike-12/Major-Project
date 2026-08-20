import { handleApiError, ok } from "@/lib/api/response";
import { requireNgoUser, isNgoAdmin } from "@/features/auth/services/auth.service";
import {
  listNgoMembers,
  listNgoInvitations,
} from "@/features/members/services/invitation.service";

export const runtime = "nodejs";

export async function GET() {
  try {
    const { ngo } = await requireNgoUser();

    const members = await listNgoMembers(ngo.ngo.id);

    // Only NGO Admins get to see the invitations list
    const invitations = isNgoAdmin(ngo.membership)
      ? await listNgoInvitations(ngo.ngo.id)
      : [];

    return ok({
      ngo: {
        id: ngo.ngo.id,
        name: ngo.ngo.name,
      },
      members,
      invitations,
      isAdmin: isNgoAdmin(ngo.membership),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
