import { type NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/response";
import { getInvitationByToken } from "@/features/members/services/invitation.service";

export const runtime = "nodejs";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ token: string }> },
) {
  try {
    const { token } = await params;
    const invitation = await getInvitationByToken(token);
    return ok(invitation);
  } catch (error) {
    return handleApiError(error);
  }
}
