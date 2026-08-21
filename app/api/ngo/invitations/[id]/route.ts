import { type NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/response";
import { requireNgoAdmin } from "@/features/auth/services/auth.service";
import { cancelNgoInvitation } from "@/features/members/services/invitation.service";

export const runtime = "nodejs";

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const ctx = await requireNgoAdmin();
    const { id } = await params;

    const result = await cancelNgoInvitation(ctx.ngo.ngo.id, id, ctx.user.id);

    return ok(result);
  } catch (error) {
    return handleApiError(error);
  }
}
