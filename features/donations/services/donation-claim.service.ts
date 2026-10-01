import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  AppError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "@/lib/errors";
import { recordAuditEvent, AUDIT_ACTIONS, AUDIT_ENTITY_TYPES } from "@/features/audit";
import type { Database } from "@/lib/database.types";

export type DonationClaimRow = Database["public"]["Tables"]["donation_claims"]["Row"];
export type NgoResourceRow = Database["public"]["Tables"]["ngo_resources"]["Row"];

export interface ClaimDonationResult {
  claim_id: string;
  donation_id: string;
  ngo_id: string;
  claimed_by: string;
  claimed_at: string;
  status: string;
}

export interface ConfirmReceiptResult {
  claim_id: string;
  donation_id: string;
  resource_id: string;
  ngo_id: string;
  received_by: string;
  received_at: string;
  status: string;
}

/**
 * Claim an available donation atomically for the calling NGO Admin's verified organization.
 */
export async function claimDonation(
  client: SupabaseClient<Database>,
  donationId: string,
  actorUserId: string,
  notes?: string | null,
): Promise<ClaimDonationResult> {
  const { data, error } = await client.rpc("claim_donation", {
    p_donation_id: donationId,
    p_notes: notes ?? undefined,
  });

  if (error) {
    const msg = error.message;
    if (
      error.code === "42501" ||
      msg.includes("Only NGO Admins") ||
      msg.includes("Only verified NGOs") ||
      msg.includes("not a member")
    ) {
      throw new ForbiddenError(msg);
    }
    if (msg.includes("already been claimed")) {
      throw new ConflictError(msg);
    }
    if (
      msg.includes("expired") ||
      msg.includes("cancelled") ||
      msg.includes("not available") ||
      msg.includes("not yet available")
    ) {
      throw new ValidationError(msg);
    }
    if (msg.includes("not found")) {
      throw new NotFoundError(msg);
    }
    throw new AppError("CLAIM_ERROR", msg, 400);
  }

  const result = data as unknown as ClaimDonationResult;
  if (!result?.claim_id) {
    throw new AppError("DATABASE_ERROR", "Donation claim was not persisted.", 500);
  }

  const admin = createAdminClient();
  const { data: donation } = await admin
    .from("donations")
    .select("title, quantity, unit, donation_type")
    .eq("id", donationId)
    .maybeSingle();

  await recordAuditEvent({
    actorUserId,
    organizationId: result.ngo_id,
    action: AUDIT_ACTIONS.DONATION_CLAIMED,
    entityType: AUDIT_ENTITY_TYPES.DONATION,
    entityId: donationId,
    metadata: {
      claimId: result.claim_id,
      title: donation?.title,
      quantity: donation?.quantity,
      unit: donation?.unit,
      category: donation?.donation_type,
      notes: notes || null,
    },
  });

  return result;
}

/**
 * Confirm physical receipt of a claimed donation, atomically updating states and
 * registering the resource for future beneficiary allocation.
 */
export async function confirmDonationReceipt(
  client: SupabaseClient<Database>,
  donationId: string,
  actorUserId: string,
): Promise<ConfirmReceiptResult> {
  const { data, error } = await client.rpc("confirm_donation_receipt", {
    p_donation_id: donationId,
  });

  if (error) {
    const msg = error.message;
    if (
      error.code === "42501" ||
      msg.includes("another organization") ||
      msg.includes("Only NGO Admins") ||
      msg.includes("not a member")
    ) {
      throw new ForbiddenError(msg);
    }
    if (msg.includes("already been confirmed")) {
      throw new ConflictError(msg);
    }
    if (msg.includes("not in a claimed state")) {
      throw new ValidationError(msg);
    }
    if (msg.includes("not found")) {
      throw new NotFoundError(msg);
    }
    throw new AppError("RECEIPT_ERROR", msg, 400);
  }

  const result = data as unknown as ConfirmReceiptResult;
  if (!result?.resource_id) {
    throw new AppError("DATABASE_ERROR", "Donation receipt was not persisted.", 500);
  }

  const admin = createAdminClient();
  const { data: donation } = await admin
    .from("donations")
    .select("title, quantity, unit, donation_type")
    .eq("id", donationId)
    .maybeSingle();

  await recordAuditEvent({
    actorUserId,
    organizationId: result.ngo_id,
    action: AUDIT_ACTIONS.DONATION_RECEIVED,
    entityType: AUDIT_ENTITY_TYPES.DONATION,
    entityId: donationId,
    metadata: {
      claimId: result.claim_id,
      resourceId: result.resource_id,
      title: donation?.title,
      quantity: donation?.quantity,
      unit: donation?.unit,
      category: donation?.donation_type,
    },
  });

  return result;
}

/**
 * List all donation claims for a specific NGO with joined donation and staff profiles.
 */
export async function listNgoClaims(ngoId: string) {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("donation_claims")
    .select(
      `
      *,
      donation:donations (*),
      claimed_by_profile:profiles!donation_claims_claimed_by_fkey (
        id,
        full_name
      ),
      received_by_profile:profiles!donation_claims_received_by_fkey (
        id,
        full_name
      )
    `,
    )
    .eq("ngo_id", ngoId)
    .order("claimed_at", { ascending: false });

  if (error) throw new AppError("DATABASE_ERROR", error.message, 500);

  const donationIds = (data || []).map((c) => c.donation_id);
  const { data: assignments } = donationIds.length
    ? await admin
        .from("member_assignments")
        .select(
          `
          id,
          donation_id,
          assigned_to,
          status,
          assigned_to_profile:profiles!member_assignments_assigned_to_fkey (
            id,
            full_name
          )
        `,
        )
        .in("donation_id", donationIds)
        .in("status", ["ASSIGNED", "IN_PROGRESS", "COMPLETED"])
    : { data: [] };

  const assignmentByDonation = new Map(
    (assignments || []).map((a) => [a.donation_id, a]),
  );

  return (data || []).map((claim) => ({
    ...claim,
    active_assignment: assignmentByDonation.get(claim.donation_id) || null,
  }));
}

/**
 * List all NGO-owned resources ready for future beneficiary allocation.
 */
export async function listNgoResources(ngoId: string) {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("ngo_resources")
    .select(
      `
      *,
      received_by_profile:profiles!ngo_resources_received_by_fkey (
        id,
        full_name
      )
    `,
    )
    .eq("ngo_id", ngoId)
    .order("received_at", { ascending: false });

  if (error) throw new AppError("DATABASE_ERROR", error.message, 500);
  return data || [];
}
