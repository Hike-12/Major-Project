import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import { calculateDistanceKm } from "@/features/maps/utils/geo.utils";
import type {
  DonationRecommendationDTO,
  RecommendationConfidence,
  RecommendationResponsePayload,
  RecommendationScoreBreakdown,
} from "../types/recommendation.types";

export const MATCH_WEIGHTS = {
  PROXIMITY: 0.4,
  CATEGORY_NEED: 0.35,
  EXPIRY_URGENCY: 0.25,
} as const;

export const PROXIMITY_MAX_RADIUS_KM = 10.0;
export const MIN_RECOMMENDATION_SCORE = 20;

interface NgoContextProfile {
  id: string;
  latitude: number | null;
  longitude: number | null;
  address: string | null;
}

interface InventoryCategorySummary {
  remainingQuantity: number;
  totalQuantity: number;
  resourceCount: number;
}

interface DistributionCategorySummary {
  distributedQuantity: number;
  distributionCount: number;
}

/**
 * Deterministic Proximity Scoring (0.0 to 1.0).
 */
export function calculateProximityScore(
  ngoLat: number | null,
  ngoLng: number | null,
  donLat: number | null,
  donLng: number | null,
): { score: number; distanceKm: number | null; confidenceDowngrade: boolean } {
  if (
    ngoLat === null ||
    ngoLng === null ||
    donLat === null ||
    donLng === null ||
    isNaN(ngoLat) ||
    isNaN(ngoLng) ||
    isNaN(donLat) ||
    isNaN(donLng)
  ) {
    // Missing coordinates fallback: neutral baseline score with confidence downgrade
    return { score: 0.5, distanceKm: null, confidenceDowngrade: true };
  }

  const distKm = calculateDistanceKm(ngoLat, ngoLng, donLat, donLng);

  if (distKm <= 1.0) {
    return { score: 1.0, distanceKm: distKm, confidenceDowngrade: false };
  }

  if (distKm <= PROXIMITY_MAX_RADIUS_KM) {
    // Linear decay from 1.0 down to 0.2 at 10km
    const score = 1.0 - 0.8 * ((distKm - 1.0) / (PROXIMITY_MAX_RADIUS_KM - 1.0));
    return {
      score: Math.max(0.2, score),
      distanceKm: distKm,
      confidenceDowngrade: false,
    };
  }

  // Beyond 10km: exponential decay
  const score = Math.max(0, 0.2 * Math.exp(-(distKm - PROXIMITY_MAX_RADIUS_KM) / 5));
  return {
    score: parseFloat(score.toFixed(3)),
    distanceKm: distKm,
    confidenceDowngrade: false,
  };
}

/**
 * Deterministic Category Need Scoring (0.0 to 1.0).
 */
export function calculateCategoryNeedScore(
  category: string,
  inventoryByCategory: Map<string, InventoryCategorySummary>,
  distributionsByCategory: Map<string, DistributionCategorySummary>,
  hasActiveBeneficiaries: boolean,
): { score: number; evidenceReason: string; isHistoricalMatch: boolean } {
  const normalizedCat = category.trim().toUpperCase();
  const inv = inventoryByCategory.get(normalizedCat);
  const dist = distributionsByCategory.get(normalizedCat);

  const remaining = inv ? inv.remainingQuantity : 0;
  const recentDistributed = dist ? dist.distributedQuantity : 0;

  // Case 1: Zero current stock in category
  if (remaining === 0) {
    if (recentDistributed > 0) {
      return {
        score: 1.0,
        evidenceReason: `Zero current stock with active distribution velocity (${recentDistributed} units distributed recently).`,
        isHistoricalMatch: true,
      };
    }
    return {
      score: hasActiveBeneficiaries ? 0.9 : 0.8,
      evidenceReason: "No current inventory in this category.",
      isHistoricalMatch: false,
    };
  }

  // Case 2: Stock exists, compare against recent distribution velocity
  if (recentDistributed > 0) {
    const stockRunwayRatio = remaining / recentDistributed;
    if (stockRunwayRatio < 0.25) {
      return {
        score: 0.85,
        evidenceReason: `Low stock buffer (${remaining} units remaining vs ${recentDistributed} recent distributions).`,
        isHistoricalMatch: true,
      };
    }
    if (stockRunwayRatio < 0.6) {
      return {
        score: 0.6,
        evidenceReason: `Moderate stock balance (${remaining} units remaining).`,
        isHistoricalMatch: true,
      };
    }
    return {
      score: 0.3,
      evidenceReason: `Ample existing stock (${remaining} units remaining).`,
      isHistoricalMatch: true,
    };
  }

  // Case 3: Stock exists with no recent distribution record
  return {
    score: remaining > 100 ? 0.25 : 0.5,
    evidenceReason: `${remaining} units in stock with stable inventory buffer.`,
    isHistoricalMatch: false,
  };
}

/**
 * Deterministic Expiry Urgency Scoring (0.0 to 1.0).
 */
export function calculateExpiryUrgencyScore(
  expiryAtStr: string | null | undefined,
  availableUntilStr: string,
  referenceDate: Date = new Date(),
): { score: number; hoursUntilExpiry: number | null; isExpired: boolean } {
  const targetDateStr = expiryAtStr || availableUntilStr;
  const targetTime = new Date(targetDateStr).getTime();
  const nowTime = referenceDate.getTime();
  const diffHours = (targetTime - nowTime) / (1000 * 60 * 60);

  if (diffHours <= 0) {
    return { score: 0, hoursUntilExpiry: 0, isExpired: true };
  }

  const hours = parseFloat(diffHours.toFixed(1));

  if (hours <= 6) {
    return { score: 1.0, hoursUntilExpiry: hours, isExpired: false };
  }
  if (hours <= 24) {
    return { score: 0.85, hoursUntilExpiry: hours, isExpired: false };
  }
  if (hours <= 72) {
    return { score: 0.6, hoursUntilExpiry: hours, isExpired: false };
  }
  return { score: 0.35, hoursUntilExpiry: hours, isExpired: false };
}

/**
 * Evaluates candidate donations and produces ranked recommendations for an NGO.
 */
export async function generateDonationRecommendations(
  supabase: SupabaseClient<Database>,
  ngoId: string,
  limit = 10,
  minScore = MIN_RECOMMENDATION_SCORE,
): Promise<RecommendationResponsePayload> {
  const nowIso = new Date().toISOString();

  // 1. Fetch NGO Profile
  const { data: ngoRow, error: ngoError } = await supabase
    .from("ngos")
    .select("id, latitude, longitude, address")
    .eq("id", ngoId)
    .single();

  if (ngoError || !ngoRow) {
    throw new Error(`Failed to resolve NGO profile for ID: ${ngoId}`);
  }

  const ngoProfile: NgoContextProfile = {
    id: ngoRow.id,
    latitude: ngoRow.latitude,
    longitude: ngoRow.longitude,
    address: ngoRow.address,
  };

  // 2. Fetch Active Inventory by Category
  const { data: resources } = await supabase
    .from("ngo_resources")
    .select("category, quantity, allocated_quantity, status")
    .eq("ngo_id", ngoId);

  const inventoryByCategory = new Map<string, InventoryCategorySummary>();
  (resources || []).forEach((r) => {
    const cat = (r.category || "GENERAL").trim().toUpperCase();
    const qty = Number(r.quantity || 0);
    const alloc = Number(r.allocated_quantity || 0);
    const rem = Math.max(0, qty - alloc);

    const curr = inventoryByCategory.get(cat) || {
      remainingQuantity: 0,
      totalQuantity: 0,
      resourceCount: 0,
    };
    curr.remainingQuantity += rem;
    curr.totalQuantity += qty;
    curr.resourceCount += 1;
    inventoryByCategory.set(cat, curr);
  });

  // 3. Fetch Recent 30-Day Distributions by Category
  const thirtyDaysAgo = new Date(Date.now() - 30 * 86400000).toISOString();
  const { data: distributions } = await supabase
    .from("resource_distributions")
    .select("category, quantity")
    .eq("ngo_id", ngoId)
    .gte("distributed_at", thirtyDaysAgo);

  const distributionsByCategory = new Map<string, DistributionCategorySummary>();
  (distributions || []).forEach((d) => {
    const cat = (d.category || "GENERAL").trim().toUpperCase();
    const qty = Number(d.quantity || 0);
    const curr = distributionsByCategory.get(cat) || {
      distributedQuantity: 0,
      distributionCount: 0,
    };
    curr.distributedQuantity += qty;
    curr.distributionCount += 1;
    distributionsByCategory.set(cat, curr);
  });

  // 4. Beneficiary Count Check
  const { count: beneficiaryCount } = await supabase
    .from("beneficiaries")
    .select("id", { count: "exact", head: true })
    .eq("ngo_id", ngoId)
    .eq("status", "ACTIVE");

  const hasActiveBeneficiaries = (beneficiaryCount || 0) > 0;

  // 5. Fetch Active & Available Candidate Donations (Unclaimed, Unexpired)
  const { data: candidateDonations, error: donError } = await supabase
    .from("donations")
    .select(
      "id, title, description, donation_type, quantity, unit, donor_type, address, latitude, longitude, available_from, available_until, expiry_at, images, special_instructions",
    )
    .eq("status", "ACTIVE")
    .lte("available_from", nowIso)
    .gt("available_until", nowIso);

  if (donError || !candidateDonations) {
    throw new Error("Failed to fetch available candidate donations.");
  }

  // 6. Score each candidate
  const recommendations: DonationRecommendationDTO[] = [];
  const generatedAt = new Date().toISOString();

  for (const don of candidateDonations) {
    // Exclude if explicitly expired via expiry_at
    const urgency = calculateExpiryUrgencyScore(don.expiry_at, don.available_until);
    if (urgency.isExpired) continue;

    const prox = calculateProximityScore(
      ngoProfile.latitude,
      ngoProfile.longitude,
      don.latitude,
      don.longitude,
    );

    const need = calculateCategoryNeedScore(
      don.donation_type,
      inventoryByCategory,
      distributionsByCategory,
      hasActiveBeneficiaries,
    );

    const rawScore =
      MATCH_WEIGHTS.PROXIMITY * prox.score +
      MATCH_WEIGHTS.CATEGORY_NEED * need.score +
      MATCH_WEIGHTS.EXPIRY_URGENCY * urgency.score;

    const matchScore = Math.round(rawScore * 100);

    if (matchScore < minScore) continue;

    // Determine Confidence Level
    let confidence: RecommendationConfidence = "HIGH";
    const limitations: string[] = [];

    if (prox.confidenceDowngrade) {
      confidence = "LIMITED";
      limitations.push("Distance estimated without exact GPS coordinates.");
    } else if (!need.isHistoricalMatch && (distributions || []).length === 0) {
      confidence = "MEDIUM";
      limitations.push("Limited historical distribution baseline for organization.");
    }

    // Build Structured Human-Readable Evidence
    const evidence: string[] = [];
    if (prox.distanceKm !== null) {
      evidence.push(
        prox.distanceKm < 1.0
          ? `${Math.round(prox.distanceKm * 1000)} m away (immediate neighborhood priority)`
          : `${prox.distanceKm.toFixed(1)} km from organization center`,
      );
    }
    evidence.push(need.evidenceReason);
    if (urgency.hoursUntilExpiry !== null) {
      evidence.push(
        urgency.hoursUntilExpiry <= 6
          ? `High urgency: expires in ${urgency.hoursUntilExpiry.toFixed(1)} hrs`
          : `Available for ${urgency.hoursUntilExpiry.toFixed(1)} hrs`,
      );
    }

    const breakdown: RecommendationScoreBreakdown = {
      proximityScore: parseFloat(prox.score.toFixed(3)),
      categoryNeedScore: parseFloat(need.score.toFixed(3)),
      urgencyScore: parseFloat(urgency.score.toFixed(3)),
      rawWeightedScore: parseFloat(rawScore.toFixed(3)),
    };

    recommendations.push({
      donationId: don.id,
      title: don.title,
      category: don.donation_type,
      quantity: Number(don.quantity),
      unit: don.unit,
      donorType: don.donor_type,
      address: don.address,
      matchScore,
      rank: 0, // Assigned after sorting
      confidence,
      distanceKm: prox.distanceKm,
      hoursUntilExpiry: urgency.hoursUntilExpiry,
      scoreBreakdown: breakdown,
      evidence,
      limitations: limitations.length > 0 ? limitations : undefined,
      availableUntil: don.available_until,
      expiryAt: don.expiry_at,
      images: Array.isArray(don.images) ? don.images : [],
      specialInstructions: don.special_instructions,
      generatedAt,
    });
  }

  // 7. Sort by matchScore descending and assign rank
  recommendations.sort((a, b) => b.matchScore - a.matchScore);
  const topRanked = recommendations.slice(0, limit).map((rec, idx) => ({
    ...rec,
    rank: idx + 1,
  }));

  return {
    ngoId,
    totalCandidatesEvaluated: candidateDonations.length,
    recommendedCount: topRanked.length,
    recommendations: topRanked,
    generatedAt,
  };
}
