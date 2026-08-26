import { createAdminClient } from "@/lib/supabase/admin";
import { AppError, ValidationError } from "@/lib/errors";
import type { Json } from "@/lib/database.types";
import type {
  RecordAuditInput,
  AuditLogEntry,
  AuditMetadata,
  GetAuditLogsOptions,
  AuditLogStats,
} from "../types/audit.types";

const SENSITIVE_KEYS = new Set([
  "password",
  "confirmpassword",
  "token",
  "secret",
  "secretkey",
  "apikey",
  "accesstoken",
  "refreshtoken",
  "authorization",
  "service_role_key",
  "supabase_secret_key",
]);

/**
 * Recursively sanitize metadata to guarantee zero storage of passwords,
 * tokens, or secret credentials.
 */
export function sanitizeAuditMetadata(metadata?: AuditMetadata): Json {
  if (!metadata || typeof metadata !== "object") {
    return {};
  }

  const clean: Record<string, Json> = {};

  for (const [key, value] of Object.entries(metadata)) {
    const lowerKey = key.toLowerCase().replace(/[^a-z0-9]/g, "");
    if (SENSITIVE_KEYS.has(lowerKey)) {
      clean[key] = "[REDACTED]";
      continue;
    }

    if (value === undefined) {
      continue;
    }

    if (
      value === null ||
      typeof value === "string" ||
      typeof value === "number" ||
      typeof value === "boolean"
    ) {
      clean[key] = value;
    } else if (Array.isArray(value)) {
      clean[key] = value.map((item) => {
        if (typeof item === "object" && item !== null) {
          return sanitizeAuditMetadata(item as AuditMetadata);
        }
        return item as Json;
      });
    } else if (typeof value === "object") {
      clean[key] = sanitizeAuditMetadata(value as AuditMetadata);
    }
  }

  return clean as Json;
}

/**
 * Record a meaningful state-changing action in the immutable audit log.
 * The actor and organization context must be established server-side before calling this.
 *
 * @param input - Audit record details including actorUserId, action, entityType, etc.
 * @returns The created audit record, or null if logging failed in non-strict mode.
 */
export async function recordAuditEvent(
  input: RecordAuditInput,
): Promise<AuditLogEntry | null> {
  const {
    actorUserId,
    action,
    entityType,
    entityId = null,
    organizationId = null,
    metadata = {},
    strict = false,
  } = input;

  if (!actorUserId) {
    const err = new ValidationError("Audit logging requires a verified actorUserId.");
    if (strict) throw err;
    console.error("[AUDIT_ERROR] Missing actorUserId:", input);
    return null;
  }

  if (!action) {
    const err = new ValidationError("Audit logging requires a valid action identifier.");
    if (strict) throw err;
    console.error("[AUDIT_ERROR] Missing action:", input);
    return null;
  }

  if (!entityType) {
    const err = new ValidationError("Audit logging requires an entityType.");
    if (strict) throw err;
    console.error("[AUDIT_ERROR] Missing entityType:", input);
    return null;
  }

  try {
    const admin = createAdminClient();
    const cleanMetadata = sanitizeAuditMetadata(metadata);

    const { data: record, error } = await admin
      .from("audit_logs")
      .insert({
        actor_user_id: actorUserId,
        organization_id: organizationId,
        action,
        entity_type: entityType,
        entity_id: entityId,
        metadata: cleanMetadata,
      })
      .select()
      .single();

    if (error || !record) {
      const dbErr = new AppError(
        "DATABASE_ERROR",
        error?.message || "Failed to persist audit log record.",
        500,
      );
      if (strict) throw dbErr;
      console.error("[AUDIT_ERROR] Failed to insert audit log:", error?.message);
      return null;
    }

    return {
      id: record.id,
      actorUserId: record.actor_user_id,
      organizationId: record.organization_id,
      action: record.action,
      entityType: record.entity_type,
      entityId: record.entity_id,
      metadata: record.metadata,
      createdAt: record.created_at,
    };
  } catch (error) {
    if (strict) throw error;
    console.error("[AUDIT_ERROR] Unexpected error during audit log recording:", error);
    return null;
  }
}

/**
 * Fetch audit logs scoped to a specific NGO (for organization governance views).
 */
export async function getOrganizationAuditLogs(
  ngoId: string,
  options: GetAuditLogsOptions = {},
): Promise<{ logs: AuditLogEntry[]; total: number }> {
  const { limit = 50, offset = 0, action, entityType, entityId, actorUserId } = options;
  const admin = createAdminClient();

  let query = admin
    .from("audit_logs")
    .select("*", { count: "exact" })
    .eq("organization_id", ngoId)
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (action) query = query.eq("action", action);
  if (entityType) query = query.eq("entity_type", entityType);
  if (entityId) query = query.eq("entity_id", entityId);
  if (actorUserId) query = query.eq("actor_user_id", actorUserId);

  const { data, count, error } = await query;

  if (error) {
    throw new AppError("DATABASE_ERROR", error.message, 500);
  }

  const logs: AuditLogEntry[] = (data || []).map((r) => ({
    id: r.id,
    actorUserId: r.actor_user_id,
    organizationId: r.organization_id,
    action: r.action,
    entityType: r.entity_type,
    entityId: r.entity_id,
    metadata: r.metadata,
    createdAt: r.created_at,
  }));

  return { logs, total: count || 0 };
}

/**
 * Fetch all platform audit logs (restricted strictly to Platform Admin).
 */
export async function getPlatformAuditLogs(
  options: GetAuditLogsOptions = {},
): Promise<{ logs: AuditLogEntry[]; total: number }> {
  const {
    limit = 50,
    offset = 0,
    action,
    entityType,
    entityId,
    actorUserId,
    search,
  } = options;
  const admin = createAdminClient();

  let query = admin
    .from("audit_logs")
    .select(
      `
      id,
      actor_user_id,
      organization_id,
      action,
      entity_type,
      entity_id,
      metadata,
      created_at,
      actor:profiles!audit_logs_actor_user_id_fkey(
        id,
        full_name,
        role
      ),
      organization:ngos!audit_logs_organization_id_fkey(
        id,
        name
      )
    `,
      { count: "exact" },
    )
    .order("created_at", { ascending: false });

  if (action) query = query.eq("action", action);
  if (entityType) query = query.eq("entity_type", entityType);
  if (entityId) query = query.eq("entity_id", entityId);
  if (actorUserId) query = query.eq("actor_user_id", actorUserId);

  if (search && search.trim()) {
    const s = `%${search.trim()}%`;
    query = query.or(`action.ilike.${s},entity_type.ilike.${s},entity_id.ilike.${s}`);
  }

  query = query.range(offset, offset + limit - 1);

  const { data, count, error } = await query;

  if (error) {
    throw new AppError("DATABASE_ERROR", error.message, 500);
  }

  interface JoinedAuditRow {
    id: string;
    actor_user_id: string;
    organization_id: string | null;
    action: string;
    entity_type: string;
    entity_id: string | null;
    metadata: Json;
    created_at: string;
    actor: {
      id: string;
      full_name: string | null;
      role: string | null;
    } | null;
    organization: {
      id: string;
      name: string;
    } | null;
  }

  const rawRows = (data || []) as unknown as JoinedAuditRow[];

  const logs: AuditLogEntry[] = rawRows.map((r) => ({
    id: r.id,
    actorUserId: r.actor_user_id,
    actor: r.actor
      ? {
          id: r.actor.id,
          fullName: r.actor.full_name,
          email: null,
          role: r.actor.role,
        }
      : null,
    organizationId: r.organization_id,
    organization: r.organization
      ? {
          id: r.organization.id,
          name: r.organization.name,
        }
      : null,
    action: r.action,
    entityType: r.entity_type,
    entityId: r.entity_id,
    metadata: r.metadata,
    createdAt: r.created_at,
  }));

  return { logs, total: count || 0 };
}

/**
 * Fetch platform-wide audit counts for dashboard metrics cards.
 */
export async function getPlatformAuditStats(): Promise<AuditLogStats> {
  const admin = createAdminClient();

  const [totalRes, authRes, ngoRes, driveRes, donationRes] = await Promise.all([
    admin.from("audit_logs").select("*", { count: "exact", head: true }),
    admin
      .from("audit_logs")
      .select("*", { count: "exact", head: true })
      .in("action", ["USER_LOGIN", "USER_LOGOUT"]),
    admin
      .from("audit_logs")
      .select("*", { count: "exact", head: true })
      .like("action", "NGO_%"),
    admin
      .from("audit_logs")
      .select("*", { count: "exact", head: true })
      .like("action", "DRIVE_%"),
    admin
      .from("audit_logs")
      .select("*", { count: "exact", head: true })
      .like("action", "DONATION_%"),
  ]);

  return {
    total: totalRes.count || 0,
    authCount: authRes.count || 0,
    ngoCount: ngoRes.count || 0,
    driveCount: driveRes.count || 0,
    donationCount: donationRes.count || 0,
  };
}

/**
 * Centralized auditService singleton export for developer convenience.
 */
export const auditService = {
  log: recordAuditEvent,
  getOrganizationLogs: getOrganizationAuditLogs,
  getPlatformLogs: getPlatformAuditLogs,
  getPlatformStats: getPlatformAuditStats,
};
