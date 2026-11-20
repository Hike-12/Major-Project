import { createAdminClient } from "@/lib/supabase/admin";
import type { Database } from "@/lib/database.types";
import type {
  RankedBeneficiary,
  RankedBeneficiariesResult,
  UrgencyTier,
} from "../types/beneficiary-urgency.types";

type DonationType = Database["public"]["Enums"]["donation_type"];

export const URGENCY_WEIGHTS = {
  RECENCY: 0.5,
  HOUSEHOLD: 0.35,
  AGE: 0.15,
} as const;

/**
 * Calculates continuous assistance recency score based on days elapsed.
 * Employs a 3-day cooling floor (0.05) and 30-day linear replenishment saturation (1.00).
 */
export function calculateRecencyScore(daysSinceLast: number | null): number {
  if (daysSinceLast === null || isNaN(daysSinceLast) || daysSinceLast < 0) {
    return 1.0; // Unassisted
  }
  if (daysSinceLast <= 3) {
    return 0.05;
  }
  if (daysSinceLast <= 30) {
    const score = 0.05 + 0.95 * ((daysSinceLast - 3) / 27);
    return parseFloat(score.toFixed(3));
  }
  return 1.0;
}

/**
 * Calculates household size score scaling sub-linearly with saturation at H=7.
 * Sh = min(1.0, 0.20 + (2/15) * (H - 1))
 */
export function calculateHouseholdScore(householdSize: number): number {
  const h = Math.max(1, Math.floor(householdSize || 1));
  const score = Math.min(1.0, 0.2 + (2 / 15) * (h - 1));
  return parseFloat(score.toFixed(3));
}

/**
 * Calculates demographic age score from date of birth.
 * Imputes 0.50 neutral baseline when date of birth is unrecorded.
 */
export function calculateAgeScore(
  dateOfBirth: string | null | undefined,
  referenceDate: Date = new Date(),
): { score: number; age: number | null } {
  if (!dateOfBirth || !dateOfBirth.trim()) {
    return { score: 0.5, age: null };
  }

  const dobTime = new Date(dateOfBirth).getTime();
  if (isNaN(dobTime)) {
    return { score: 0.5, age: null };
  }

  const ageMs = referenceDate.getTime() - dobTime;
  const ageYears = Math.floor(ageMs / (1000 * 60 * 60 * 24 * 365.25));

  if (ageYears < 0) return { score: 0.5, age: null };
  if (ageYears < 18) return { score: 1.0, age: ageYears };
  if (ageYears <= 25) return { score: 0.6, age: ageYears };
  if (ageYears < 60) return { score: 0.4, age: ageYears };
  if (ageYears < 65) return { score: 0.8, age: ageYears };
  return { score: 1.0, age: ageYears };
}

/**
 * Computes composite urgency score [0, 100].
 */
export function calculateCompositeUrgencyScore(
  recencyScore: number,
  householdScore: number,
  ageScore: number,
): number {
  const raw =
    URGENCY_WEIGHTS.RECENCY * recencyScore +
    URGENCY_WEIGHTS.HOUSEHOLD * householdScore +
    URGENCY_WEIGHTS.AGE * ageScore;
  return Math.round(raw * 100);
}

/**
 * Resolves UrgencyTier label based on numeric score.
 */
export function getUrgencyTier(score: number): UrgencyTier {
  if (score >= 90) return "CRITICAL";
  if (score >= 75) return "HIGH";
  if (score >= 50) return "MODERATE";
  return "COOLED_OFF";
}

/**
 * Queries active beneficiaries for an NGO and ranks them by urgency for a specific resource category.
 */
export async function getRankedBeneficiariesForNgo(
  ngoId: string,
  category?: string | null,
): Promise<RankedBeneficiariesResult> {
  const admin = createAdminClient();
  const normalizedCategory = category?.trim().toUpperCase() || null;
  const now = new Date();

  // 1. Fetch active beneficiaries belonging to caller's NGO
  const { data: beneficiaries, error: beneError } = await admin
    .from("beneficiaries")
    .select(
      "id, full_name, phone, address, city, date_of_birth, household_size, status, created_at",
    )
    .eq("ngo_id", ngoId)
    .eq("status", "ACTIVE");

  if (beneError || !beneficiaries) {
    throw new Error(
      `Failed to load active beneficiaries: ${beneError?.message || "Unknown error"}`,
    );
  }

  if (beneficiaries.length === 0) {
    return {
      category: normalizedCategory,
      totalEvaluated: 0,
      beneficiaries: [],
      generatedAt: now.toISOString(),
    };
  }

  const beneficiaryIds = beneficiaries.map((b) => b.id);

  // 2. Fetch completed distributions to compute recency
  let distQuery = admin
    .from("resource_distributions")
    .select("beneficiary_id, category, distributed_at, status")
    .eq("status", "COMPLETED");

  if (normalizedCategory) {
    distQuery = distQuery.eq("category", normalizedCategory as DonationType);
  }

  // Filter distributions by beneficiary ID
  distQuery = distQuery.in("beneficiary_id", beneficiaryIds);

  const { data: distributions } = await distQuery;

  // Map latest distribution per beneficiary: beneficiary_id -> { distributed_at, category }
  const latestDistMap = new Map<string, { distributedAt: string; category: string }>();

  (distributions || []).forEach((d) => {
    const existing = latestDistMap.get(d.beneficiary_id);
    if (!existing || new Date(d.distributed_at) > new Date(existing.distributedAt)) {
      latestDistMap.set(d.beneficiary_id, {
        distributedAt: d.distributed_at,
        category: d.category,
      });
    }
  });

  // 3. Score and evaluate each candidate beneficiary
  const ranked: RankedBeneficiary[] = beneficiaries.map((b) => {
    const latest = latestDistMap.get(b.id);
    let daysSinceLast: number | null = null;

    if (latest) {
      const diffMs = now.getTime() - new Date(latest.distributedAt).getTime();
      daysSinceLast = Math.max(0, diffMs / (1000 * 60 * 60 * 24));
    }

    const recencyScore = calculateRecencyScore(daysSinceLast);
    const householdScore = calculateHouseholdScore(b.household_size);
    const { score: ageScore, age } = calculateAgeScore(b.date_of_birth, now);
    const urgencyScore = calculateCompositeUrgencyScore(
      recencyScore,
      householdScore,
      ageScore,
    );
    const urgencyTier = getUrgencyTier(urgencyScore);

    // Build human-readable factual reasons
    const factualReasons: string[] = [];
    if (daysSinceLast === null) {
      factualReasons.push(
        normalizedCategory
          ? `Never received ${normalizedCategory.toLowerCase()} relief (maximum urgency).`
          : "Never received relief assistance (maximum urgency).",
      );
    } else if (daysSinceLast <= 3) {
      factualReasons.push(
        `Received ${latest?.category.toLowerCase() || "relief"} ${Math.round(daysSinceLast)} days ago (cooling-off window).`,
      );
    } else if (daysSinceLast <= 30) {
      factualReasons.push(
        `Last received ${latest?.category.toLowerCase() || "relief"} ${Math.round(daysSinceLast)} days ago (depletion ramp).`,
      );
    } else {
      factualReasons.push(
        `Last received ${latest?.category.toLowerCase() || "relief"} ${Math.round(daysSinceLast)} days ago (supplies exhausted).`,
      );
    }

    if (b.household_size >= 6) {
      factualReasons.push(
        `Large household of ${b.household_size} members (high dependency).`,
      );
    } else if (b.household_size >= 3) {
      factualReasons.push(`Household of ${b.household_size} members.`);
    } else {
      factualReasons.push("Single-person household.");
    }

    if (age !== null) {
      if (age >= 65) factualReasons.push(`Senior primary contact (${age} yrs).`);
      else if (age >= 60) factualReasons.push(`Aging primary contact (${age} yrs).`);
      else if (age < 18)
        factualReasons.push(`Adolescent head of household (${age} yrs).`);
      else if (age <= 25)
        factualReasons.push(`Young adult primary contact (${age} yrs).`);
      else factualReasons.push(`Working-age primary contact (${age} yrs).`);
    } else {
      factualReasons.push("Date of birth unrecorded (neutral baseline).");
    }

    return {
      id: b.id,
      fullName: b.full_name,
      phone: b.phone,
      city: b.city,
      address: b.address,
      householdSize: b.household_size,
      dateOfBirth: b.date_of_birth,
      primaryAge: age,
      status: b.status,
      urgencyScore,
      urgencyTier,
      rank: 0,
      scoreBreakdown: {
        recencyScore,
        householdScore,
        ageScore,
        compositeWeightedScore: parseFloat(
          (
            URGENCY_WEIGHTS.RECENCY * recencyScore +
            URGENCY_WEIGHTS.HOUSEHOLD * householdScore +
            URGENCY_WEIGHTS.AGE * ageScore
          ).toFixed(3),
        ),
        daysSinceLastAssistance:
          daysSinceLast !== null ? parseFloat(daysSinceLast.toFixed(1)) : null,
        lastCategoryReceived: latest?.category || null,
        lastDistributedAt: latest?.distributedAt || null,
      },
      factualReasons,
    };
  });

  // 4. Sort descending by urgency score and assign ranks
  ranked.sort((a, b) => b.urgencyScore - a.urgencyScore);
  ranked.forEach((b, idx) => {
    b.rank = idx + 1;
  });

  return {
    category: normalizedCategory,
    totalEvaluated: ranked.length,
    beneficiaries: ranked,
    generatedAt: now.toISOString(),
  };
}
