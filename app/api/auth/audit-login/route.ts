import { handleApiError, ok } from "@/lib/api/response";
import { requireAuth } from "@/features/auth/services/auth.service";
import { recordAuditEvent, AUDIT_ACTIONS, AUDIT_ENTITY_TYPES } from "@/features/audit";

export const runtime = "nodejs";

export async function POST() {
  try {
    const { user } = await requireAuth();
    await recordAuditEvent({
      actorUserId: user.id,
      action: AUDIT_ACTIONS.USER_LOGIN,
      entityType: AUDIT_ENTITY_TYPES.USER,
      entityId: user.id,
      metadata: { email: user.email || null },
    });
    return ok({ logged: true });
  } catch (error) {
    return handleApiError(error);
  }
}
