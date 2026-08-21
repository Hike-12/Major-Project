import { createAdminClient } from "@/lib/supabase/admin";
import { AppError, NotFoundError, ValidationError } from "@/lib/errors";
import type { Database } from "@/lib/database.types";
import { recordAuditEvent, AUDIT_ACTIONS, AUDIT_ENTITY_TYPES } from "@/features/audit";

export type NgoVerificationStatus =
  Database["public"]["Enums"]["ngo_verification_status"];

export interface AdminNgoItem {
  id: string;
  name: string;
  description: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  verification_status: NgoVerificationStatus;
  verification_proof_path: string | null;
  verification_proof_url: string | null;
  verification_reviewed_by: string | null;
  verification_reviewed_at: string | null;
  verification_rejection_reason: string | null;
  created_at: string;
  updated_at: string;
  member_count: number;
  admin_user?: {
    id: string;
    full_name: string;
  } | null;
}

export interface ListNgosFilter {
  status?: NgoVerificationStatus | "ALL";
  search?: string;
  limit?: number;
  offset?: number;
}

export async function listNgosForAdmin(filter: ListNgosFilter = {}): Promise<{
  ngos: AdminNgoItem[];
  total: number;
  counts: {
    all: number;
    pending: number;
    verified: number;
    rejected: number;
    suspended: number;
  };
}> {
  const admin = createAdminClient();
  const limit = Math.min(Math.max(filter.limit || 50, 1), 100);
  const offset = Math.max(filter.offset || 0, 0);

  // 1. Fetch counts for all statuses
  const { data: allNgos, error: countErr } = await admin
    .from("ngos")
    .select("id, verification_status");

  if (countErr) {
    throw new AppError("DATABASE_ERROR", countErr.message, 500);
  }

  const counts = {
    all: allNgos?.length || 0,
    pending: allNgos?.filter((n) => n.verification_status === "PENDING").length || 0,
    verified: allNgos?.filter((n) => n.verification_status === "VERIFIED").length || 0,
    rejected: allNgos?.filter((n) => n.verification_status === "REJECTED").length || 0,
    suspended: allNgos?.filter((n) => n.verification_status === "SUSPENDED").length || 0,
  };

  // 2. Query filtered NGOs
  let query = admin
    .from("ngos")
    .select("*, ngo_members(user_id, role, profiles(id, full_name))", { count: "exact" });

  if (filter.status && filter.status !== "ALL") {
    query = query.eq("verification_status", filter.status);
  }

  if (filter.search && filter.search.trim()) {
    const term = `%${filter.search.trim()}%`;
    query = query.or(
      `name.ilike.${term},email.ilike.${term},phone.ilike.${term},address.ilike.${term}`,
    );
  }

  query = query
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  const { data: rows, count, error } = await query;
  if (error) {
    throw new AppError("DATABASE_ERROR", error.message, 500);
  }

  // 3. Transform and generate signed URLs for proof documents
  const ngos: AdminNgoItem[] = await Promise.all(
    (rows || []).map(async (row) => {
      let proofUrl: string | null = null;
      if (row.verification_proof_path) {
        const { data: signed } = await admin.storage
          .from("ngo-verification-proofs")
          .createSignedUrl(row.verification_proof_path, 3600);
        proofUrl = signed?.signedUrl || null;
      }

      interface MemberJoin {
        user_id: string;
        role: Database["public"]["Enums"]["ngo_role"];
        profiles: { id: string; full_name: string } | null;
      }
      const members =
        (row as unknown as { ngo_members?: MemberJoin[] }).ngo_members || [];
      const adminMember = members.find((m) => m.role === "NGO_ADMIN");
      const adminProfile = adminMember?.profiles;

      return {
        id: row.id,
        name: row.name,
        description: row.description,
        email: row.email,
        phone: row.phone,
        address: row.address,
        latitude: row.latitude,
        longitude: row.longitude,
        verification_status: row.verification_status,
        verification_proof_path: row.verification_proof_path,
        verification_proof_url: proofUrl,
        verification_reviewed_by: row.verification_reviewed_by,
        verification_reviewed_at: row.verification_reviewed_at,
        verification_rejection_reason: row.verification_rejection_reason,
        created_at: row.created_at,
        updated_at: row.updated_at,
        member_count: members.length,
        admin_user: adminProfile
          ? {
              id: adminProfile.id,
              full_name: adminProfile.full_name,
            }
          : null,
      };
    }),
  );

  return {
    ngos,
    total: count || 0,
    counts,
  };
}

export async function updateNgoVerification(
  adminUserId: string,
  ngoId: string,
  status: NgoVerificationStatus,
  rejectionReason?: string | null,
): Promise<AdminNgoItem> {
  const admin = createAdminClient();

  if (!["VERIFIED", "REJECTED", "SUSPENDED", "PENDING"].includes(status)) {
    throw new ValidationError("Invalid verification status.");
  }

  if (status === "REJECTED" && (!rejectionReason || !rejectionReason.trim())) {
    throw new ValidationError("A reason must be provided when rejecting an NGO.");
  }

  const { data: existing, error: findErr } = await admin
    .from("ngos")
    .select("id, name, verification_status")
    .eq("id", ngoId)
    .maybeSingle();

  if (findErr) {
    throw new AppError("DATABASE_ERROR", findErr.message, 500);
  }
  if (!existing) {
    throw new NotFoundError("NGO not found.");
  }

  const updatePayload: Database["public"]["Tables"]["ngos"]["Update"] = {
    verification_status: status,
    verification_reviewed_by: adminUserId,
    verification_reviewed_at: new Date().toISOString(),
    verification_rejection_reason:
      status === "REJECTED" || status === "SUSPENDED"
        ? rejectionReason?.trim() || null
        : null,
    updated_at: new Date().toISOString(),
  };

  const { data: updated, error: updateErr } = await admin
    .from("ngos")
    .update(updatePayload)
    .eq("id", ngoId)
    .select()
    .single();

  if (updateErr) {
    throw new AppError("DATABASE_ERROR", updateErr.message, 500);
  }

  const auditAction =
    status === "VERIFIED"
      ? AUDIT_ACTIONS.NGO_VERIFICATION_APPROVED
      : status === "REJECTED"
        ? AUDIT_ACTIONS.NGO_VERIFICATION_REJECTED
        : status === "SUSPENDED"
          ? AUDIT_ACTIONS.NGO_VERIFICATION_SUSPENDED
          : AUDIT_ACTIONS.NGO_VERIFICATION_SUBMITTED;

  await recordAuditEvent({
    actorUserId: adminUserId,
    organizationId: ngoId,
    action: auditAction,
    entityType: AUDIT_ENTITY_TYPES.NGO,
    entityId: ngoId,
    metadata: {
      ngoName: updated.name,
      previousStatus: existing.verification_status,
      newStatus: status,
      rejectionReason: updatePayload.verification_rejection_reason,
    },
  });

  return {
    id: updated.id,
    name: updated.name,
    description: updated.description,
    email: updated.email,
    phone: updated.phone,
    address: updated.address,
    latitude: updated.latitude,
    longitude: updated.longitude,
    verification_status: updated.verification_status,
    verification_proof_path: updated.verification_proof_path,
    verification_proof_url: null,
    verification_reviewed_by: updated.verification_reviewed_by,
    verification_reviewed_at: updated.verification_reviewed_at,
    verification_rejection_reason: updated.verification_rejection_reason,
    created_at: updated.created_at,
    updated_at: updated.updated_at,
    member_count: 1,
  };
}
