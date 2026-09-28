import { SupabaseClient } from "@supabase/supabase-js";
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
import type {
  AllocateResourceInput,
  AllocationResult,
  AssistanceCheckResult,
  BeneficiaryAssistanceHistoryItem,
  ResourceDistributionItem,
} from "../types/allocation.types";

/**
 * Atomically allocate and distribute an NGO resource to a beneficiary with concurrency locking,
 * duplicate assistance verification, inventory deduction, and audit trail generation.
 */
export async function allocateResource(
  client: SupabaseClient<Database>,
  input: AllocateResourceInput,
  actorUserId: string,
): Promise<AllocationResult> {
  const { data, error } = await client.rpc("allocate_and_distribute_resource", {
    p_resource_id: input.resourceId,
    p_beneficiary_id: input.beneficiaryId,
    p_quantity: input.quantity,
    p_notes: input.notes ?? undefined,
    p_override_duplicate: input.overrideDuplicate ?? false,
  });

  if (error) {
    const msg = error.message;
    if (
      error.code === "42501" ||
      msg.includes("Only NGO Admins") ||
      msg.includes("not a member") ||
      msg.includes("belongs to another organization") ||
      msg.includes("Only verified NGOs")
    ) {
      throw new ForbiddenError(msg);
    }
    if (msg.includes("DUPLICATE_ASSISTANCE_WARNING")) {
      throw new ConflictError(msg);
    }
    if (
      msg.includes("Insufficient quantity") ||
      msg.includes("greater than zero") ||
      msg.includes("inactive beneficiary")
    ) {
      throw new ValidationError(msg);
    }
    if (msg.includes("not found")) {
      throw new NotFoundError(msg);
    }
    throw new AppError("ALLOCATION_ERROR", msg, 400);
  }

  const result = data as unknown as AllocationResult;
  if (!result?.allocation_id || !result?.distribution_id) {
    throw new AppError("DATABASE_ERROR", "Allocation was not properly persisted.", 500);
  }

  // Record audit logs for allocation and completed distribution
  await recordAuditEvent({
    actorUserId,
    organizationId: result.ngo_id,
    action: AUDIT_ACTIONS.RESOURCE_ALLOCATED,
    entityType: AUDIT_ENTITY_TYPES.RESOURCE_ALLOCATION,
    entityId: result.allocation_id,
    metadata: {
      resourceId: result.resource_id,
      donationId: result.donation_id,
      beneficiaryId: result.beneficiary_id,
      beneficiaryName: result.beneficiary_name,
      category: result.category,
      quantity: result.quantity,
      unit: result.unit,
      remainingQuantity: result.remaining_quantity,
      overrideDuplicate: Boolean(input.overrideDuplicate),
    },
  });

  await recordAuditEvent({
    actorUserId,
    organizationId: result.ngo_id,
    action: AUDIT_ACTIONS.RESOURCE_DISTRIBUTED,
    entityType: AUDIT_ENTITY_TYPES.DISTRIBUTION,
    entityId: result.distribution_id,
    metadata: {
      allocationId: result.allocation_id,
      resourceId: result.resource_id,
      donationId: result.donation_id,
      beneficiaryId: result.beneficiary_id,
      beneficiaryName: result.beneficiary_name,
      category: result.category,
      quantity: result.quantity,
      unit: result.unit,
    },
  });

  return result;
}

/**
 * Check recent assistance records for a beneficiary across NGOs within a configurable window (default 30 days).
 */
export async function checkBeneficiaryAssistance(
  client: SupabaseClient<Database>,
  beneficiaryId: string,
  days = 30,
): Promise<AssistanceCheckResult> {
  const { data, error } = await client.rpc("check_beneficiary_recent_assistance", {
    p_beneficiary_id: beneficiaryId,
    p_days: days,
  });

  if (error) {
    if (error.code === "42501" || error.message.includes("another organization")) {
      throw new ForbiddenError(error.message);
    }
    if (error.message.includes("not found")) {
      throw new NotFoundError(error.message);
    }
    throw new AppError("ASSISTANCE_CHECK_ERROR", error.message, 400);
  }

  return (
    (data as unknown as AssistanceCheckResult) || {
      has_recent_assistance: false,
      count: 0,
      records: [],
    }
  );
}

/**
 * Get sanitized assistance history for a beneficiary, accessible to their managing NGO.
 */
export async function getBeneficiaryAssistanceHistory(
  client: SupabaseClient<Database>,
  beneficiaryId: string,
): Promise<BeneficiaryAssistanceHistoryItem[]> {
  const { data, error } = await client.rpc("get_beneficiary_assistance_history", {
    p_beneficiary_id: beneficiaryId,
  });

  if (error) {
    if (error.code === "42501" || error.message.includes("another organization")) {
      throw new ForbiddenError(error.message);
    }
    if (error.message.includes("not found")) {
      throw new NotFoundError(error.message);
    }
    throw new AppError("ASSISTANCE_HISTORY_ERROR", error.message, 500);
  }

  return (data as unknown as BeneficiaryAssistanceHistoryItem[]) || [];
}

/**
 * List distribution history for a specific NGO resource.
 */
export async function getResourceDistributionHistory(
  ngoId: string,
  resourceId: string,
): Promise<ResourceDistributionItem[]> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("resource_distributions")
    .select(
      `
      id,
      allocation_id,
      quantity,
      unit,
      status,
      distributed_at,
      notes,
      beneficiary:beneficiaries (
        id,
        full_name,
        phone
      ),
      distributed_by_profile:profiles!resource_distributions_distributed_by_fkey (
        id,
        full_name
      )
    `,
    )
    .eq("ngo_id", ngoId)
    .eq("resource_id", resourceId)
    .order("distributed_at", { ascending: false });

  if (error) throw new AppError("DATABASE_ERROR", error.message, 500);
  return (data as unknown as ResourceDistributionItem[]) || [];
}
