import { type NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/response";
import { createClient as createServerClient } from "@/lib/supabase/server";
import {
  acceptInvitationForExistingUser,
  registerAndAcceptInvitation,
} from "@/features/members/services/invitation.service";

export const runtime = "nodejs";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ token: string }> },
) {
  try {
    const { token } = await params;

    const supabase = await createServerClient();
    const {
      data: { user: authUser },
    } = await supabase.auth.getUser();

    // 1. Existing signed-in user accepting the invitation
    if (authUser && authUser.email) {
      const result = await acceptInvitationForExistingUser(
        token,
        authUser.id,
        authUser.email,
      );
      return ok(result);
    }

    // 2. New user registering with credentials and accepting
    const body = await request.json().catch(() => ({}));
    const fullName = body.fullName as string | undefined;
    const password = body.password as string | undefined;

    const result = await registerAndAcceptInvitation(token, {
      fullName: fullName || "",
      password: password || "",
    });

    return ok(result);
  } catch (error) {
    return handleApiError(error);
  }
}
