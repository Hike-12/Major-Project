import { createAdminClient } from "@/lib/supabase/admin";
import {
  AppError,
  NotFoundError,
  ValidationError,
} from "@/lib/services/errors";
import type { Database } from "@/lib/database.types";

export type BeneficiaryRow = Database["public"]["Tables"]["beneficiaries"]["Row"];

export interface CreateBeneficiaryInput {
  fullName: string;
  dateOfBirth?: string | null;
  gender?: string | null;
  phone?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  householdSize?: number;
  notes?: string | null;
}

export interface UpdateBeneficiaryInput {
  fullName?: string;
  dateOfBirth?: string | null;
  gender?: string | null;
  phone?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  householdSize?: number;
  notes?: string | null;
}

export interface DuplicateMatch {
  beneficiary: BeneficiaryRow;
  matchReason:
    | "MATCHING_PHONE"
    | "MATCHING_NAME_AND_DOB"
    | "MATCHING_NAME_AND_LOCATION"
    | "MATCHING_NAME";
  matchDescription: string;
}

/**
 * List beneficiaries for an NGO with optional search, status filtering, and pagination.
 */
export async function listBeneficiaries(
  ngoId: string,
  options?: {
    search?: string;
    status?: "ACTIVE" | "INACTIVE";
    limit?: number;
    offset?: number;
  },
) {
  const admin = createAdminClient();
  let query = admin
    .from("beneficiaries")
    .select(
      `
      *,
      profiles:created_by (
        id,
        full_name
      )
    `,
      { count: "exact" },
    )
    .eq("ngo_id", ngoId)
    .order("created_at", { ascending: false });

  if (options?.status) {
    query = query.eq("status", options.status);
  }

  if (options?.search && options.search.trim().length > 0) {
    const term = options.search.trim();
    // Search across name, phone, city, and address
    query = query.or(
      `full_name.ilike.%${term}%,phone.ilike.%${term}%,city.ilike.%${term}%,address.ilike.%${term}%`,
    );
  }

  if (typeof options?.limit === "number") {
    const from = options.offset || 0;
    const to = from + options.limit - 1;
    query = query.range(from, to);
  }

  const { data, count, error } = await query;

  if (error) {
    throw new AppError("DATABASE_ERROR", error.message, 500);
  }

  const beneficiaries = (data || []).map((b) => {
    const creator = Array.isArray(b.profiles) ? b.profiles[0] : b.profiles;
    return {
      ...b,
      created_by_name: creator?.full_name || "Team Member",
    };
  });

  return {
    beneficiaries,
    totalCount: count || 0,
  };
}

/**
 * Get detailed beneficiary record by ID.
 */
export async function getBeneficiaryById(ngoId: string, beneficiaryId: string) {
  const admin = createAdminClient();

  const { data: b, error } = await admin
    .from("beneficiaries")
    .select(
      `
      *,
      profiles:created_by (
        id,
        full_name
      )
    `,
    )
    .eq("id", beneficiaryId)
    .eq("ngo_id", ngoId)
    .maybeSingle();

  if (error || !b) {
    throw new NotFoundError("Beneficiary record not found.");
  }

  const creator = Array.isArray(b.profiles) ? b.profiles[0] : b.profiles;
  return {
    ...b,
    created_by_name: creator?.full_name || "Team Member",
  };
}

/**
 * Deterministic rule-based duplicate detection within the same NGO.
 */
export async function findPotentialDuplicates(
  ngoId: string,
  input: {
    fullName: string;
    phone?: string | null;
    dateOfBirth?: string | null;
    city?: string | null;
    address?: string | null;
  },
): Promise<DuplicateMatch[]> {
  const admin = createAdminClient();
  const normalizedName = input.fullName.trim().toLowerCase();
  const cleanPhone = input.phone?.trim() || "";

  // Query active beneficiaries within the same NGO
  let query = admin
    .from("beneficiaries")
    .select("*")
    .eq("ngo_id", ngoId)
    .eq("status", "ACTIVE");

  // Build OR condition for initial candidate retrieval
  const conditions: string[] = [];
  conditions.push(`full_name.ilike.%${normalizedName}%`);
  if (cleanPhone.length >= 7) {
    conditions.push(`phone.eq.${cleanPhone}`);
  }

  query = query.or(conditions.join(","));

  const { data: candidates, error } = await query;
  if (error || !candidates) {
    return [];
  }

  const matches: DuplicateMatch[] = [];

  for (const c of candidates) {
    const candidateName = c.full_name.trim().toLowerCase();
    const candidatePhone = c.phone?.trim();

    // Signal 1: Identical phone number
    if (cleanPhone.length >= 7 && candidatePhone === cleanPhone) {
      matches.push({
        beneficiary: c,
        matchReason: "MATCHING_PHONE",
        matchDescription: `Shares the exact same contact phone number (${c.phone}).`,
      });
      continue;
    }

    // Signal 2: Matching full name + Date of Birth
    if (
      candidateName === normalizedName &&
      input.dateOfBirth &&
      c.date_of_birth === input.dateOfBirth
    ) {
      matches.push({
        beneficiary: c,
        matchReason: "MATCHING_NAME_AND_DOB",
        matchDescription: `Shares the same name and date of birth (${c.date_of_birth}).`,
      });
      continue;
    }

    // Signal 3: Matching full name + Location/City
    if (
      candidateName === normalizedName &&
      input.city &&
      c.city &&
      c.city.toLowerCase() === input.city.trim().toLowerCase()
    ) {
      matches.push({
        beneficiary: c,
        matchReason: "MATCHING_NAME_AND_LOCATION",
        matchDescription: `Shares the same name and registered city (${c.city}).`,
      });
      continue;
    }

    // Signal 4: Exact Name match alone
    if (candidateName === normalizedName) {
      matches.push({
        beneficiary: c,
        matchReason: "MATCHING_NAME",
        matchDescription: `Has an identical name registered in your organization.`,
      });
    }
  }

  return matches;
}

/**
 * Register a new beneficiary for the NGO, with optional duplicate check override.
 */
export async function createBeneficiary(
  ngoId: string,
  creatorUserId: string,
  input: CreateBeneficiaryInput,
  options?: { overrideDuplicate?: boolean },
) {
  const fullName = input.fullName?.trim();
  if (!fullName || fullName.length === 0) {
    throw new ValidationError("Beneficiary full name is required.");
  }

  const householdSize = input.householdSize ?? 1;
  if (householdSize < 1) {
    throw new ValidationError("Household size must be at least 1.");
  }

  // Duplicate detection check
  if (!options?.overrideDuplicate) {
    const potentialMatches = await findPotentialDuplicates(ngoId, {
      fullName,
      phone: input.phone,
      dateOfBirth: input.dateOfBirth,
      city: input.city,
      address: input.address,
    });

    if (potentialMatches.length > 0) {
      return {
        duplicateDetected: true,
        potentialMatches,
      };
    }
  }

  const admin = createAdminClient();

  const { data: beneficiary, error } = await admin
    .from("beneficiaries")
    .insert({
      ngo_id: ngoId,
      full_name: fullName,
      date_of_birth: input.dateOfBirth || null,
      gender: input.gender?.trim() || null,
      phone: input.phone?.trim() || null,
      address: input.address?.trim() || null,
      city: input.city?.trim() || null,
      state: input.state?.trim() || null,
      country: input.country?.trim() || null,
      latitude: input.latitude ?? null,
      longitude: input.longitude ?? null,
      household_size: householdSize,
      notes: input.notes?.trim() || null,
      status: "ACTIVE",
      created_by: creatorUserId,
    })
    .select()
    .single();

  if (error || !beneficiary) {
    throw new AppError("DATABASE_ERROR", error?.message || "Failed to create beneficiary record.", 500);
  }

  return {
    duplicateDetected: false,
    beneficiary,
  };
}

/**
 * Update beneficiary details.
 */
export async function updateBeneficiary(
  ngoId: string,
  beneficiaryId: string,
  input: UpdateBeneficiaryInput,
) {
  const admin = createAdminClient();

  // Verify ownership
  const { data: existing } = await admin
    .from("beneficiaries")
    .select("id")
    .eq("id", beneficiaryId)
    .eq("ngo_id", ngoId)
    .maybeSingle();

  if (!existing) {
    throw new NotFoundError("Beneficiary record not found.");
  }

  if (input.fullName !== undefined && input.fullName.trim().length === 0) {
    throw new ValidationError("Beneficiary full name cannot be empty.");
  }

  if (input.householdSize !== undefined && input.householdSize < 1) {
    throw new ValidationError("Household size must be at least 1.");
  }

  const { data: updated, error } = await admin
    .from("beneficiaries")
    .update({
      full_name: input.fullName?.trim(),
      date_of_birth: input.dateOfBirth,
      gender: input.gender?.trim(),
      phone: input.phone?.trim(),
      address: input.address?.trim(),
      city: input.city?.trim(),
      state: input.state?.trim(),
      country: input.country?.trim(),
      latitude: input.latitude,
      longitude: input.longitude,
      household_size: input.householdSize,
      notes: input.notes?.trim(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", beneficiaryId)
    .eq("ngo_id", ngoId)
    .select()
    .single();

  if (error || !updated) {
    throw new AppError("DATABASE_ERROR", error?.message || "Failed to update beneficiary record.", 500);
  }

  return updated;
}

/**
 * Deactivate or Reactivate a beneficiary (soft status transition without deletion).
 */
export async function setBeneficiaryStatus(
  ngoId: string,
  beneficiaryId: string,
  status: "ACTIVE" | "INACTIVE",
) {
  const admin = createAdminClient();

  const { data: existing } = await admin
    .from("beneficiaries")
    .select("id, status")
    .eq("id", beneficiaryId)
    .eq("ngo_id", ngoId)
    .maybeSingle();

  if (!existing) {
    throw new NotFoundError("Beneficiary record not found.");
  }

  const archivedAt = status === "INACTIVE" ? new Date().toISOString() : null;

  const { data: updated, error } = await admin
    .from("beneficiaries")
    .update({
      status,
      archived_at: archivedAt,
      updated_at: new Date().toISOString(),
    })
    .eq("id", beneficiaryId)
    .eq("ngo_id", ngoId)
    .select()
    .single();

  if (error || !updated) {
    throw new AppError("DATABASE_ERROR", error?.message || "Failed to update beneficiary status.", 500);
  }

  return updated;
}
