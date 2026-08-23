import { type NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/response";
import {
  requireNgoUser,
  requireNgoAdmin,
  isNgoAdmin,
} from "@/features/auth/services/auth.service";
import {
  listNgoMembers,
  listNgoInvitations,
} from "@/features/members/services/invitation.service";

export const runtime = "nodejs";

export async function GET() {
  try {
    const { ngo } = await requireNgoUser();

    const memberData = await listNgoMembers(ngo.ngo.id);

    // Only NGO Admins get to see the invitations list
    const invitations = isNgoAdmin(ngo.membership)
      ? await listNgoInvitations(ngo.ngo.id)
      : [];

    return ok({
      ngo: {
        id: ngo.ngo.id,
        name: ngo.ngo.name,
      },
      members: memberData.members,
      groups: memberData.groups,
      invitations,
      isAdmin: isNgoAdmin(ngo.membership),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { supabase } = await requireNgoAdmin();
    const searchParams = new URL(request.url).searchParams;
    const relationshipId = searchParams.get("relationshipId");
    const groupId = searchParams.get("groupId");
    const { removeVolunteerConnection, removeVolunteerGroupConnection } =
      await import("@/features/members/services/invitation.service");

    if (relationshipId) {
      return ok(await removeVolunteerConnection(supabase, relationshipId));
    }
    if (groupId) {
      return ok(await removeVolunteerGroupConnection(supabase, groupId));
    }

    throw new Error("relationshipId or groupId is required");
  } catch (error) {
    return handleApiError(error);
  }
}
