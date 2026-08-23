import { createClient } from "@/lib/supabase/server";
import { handleApiError, ok } from "@/lib/api/response";
import { getAuthContext } from "@/features/auth/services/auth.service";
import { recordAuditEvent, AUDIT_ACTIONS, AUDIT_ENTITY_TYPES } from "@/features/audit";

export const runtime = "nodejs";

/**
 * Server-side logout endpoint.
 * Signs out from Supabase Auth and clears session cookies.
 */
export async function POST() {
  try {
    const { user } = await getAuthContext();
    await recordAuditEvent({
      actorUserId: user.id,
      action: AUDIT_ACTIONS.USER_LOGOUT,
      entityType: AUDIT_ENTITY_TYPES.USER,
      entityId: user.id,
      metadata: { email: user.email || null },
    });

    const supabase = await createClient();
    await supabase.auth.signOut();
    return ok({ loggedOut: true });
  } catch (error) {
    return handleApiError(error);
  }
}
