/**
 * Strict TypeScript types for the Donation-to-NGO Recommendation Engine.
 * Advisory-only deterministic matching contract.
 */

export type RecommendationConfidence = "HIGH" | "MEDIUM" | "LIMITED";

export interface RecommendationScoreBreakdown {
  proximityScore: number; // 0.0 - 1.0 (weight: 0.40)
  categoryNeedScore: number; // 0.0 - 1.0 (weight: 0.35)
  urgencyScore: number; // 0.0 - 1.0 (weight: 0.25)
  rawWeightedScore: number; // 0.0 - 1.0
}

export interface DonationRecommendationDTO {
  donationId: string;
  title: string;
  category: string;
  quantity: number;
  unit: string;
  donorType: string;
  address: string;
  matchScore: number; // 0 - 100 integer
  rank: number; // 1-based ranking
  confidence: RecommendationConfidence;
  distanceKm: number | null;
  hoursUntilExpiry: number | null;
  scoreBreakdown: RecommendationScoreBreakdown;
  evidence: string[]; // Human-readable structured evidence items
  limitations?: string[]; // Missing signals or edge case caveats
  availableUntil: string;
  expiryAt: string | null;
  images: string[];
  specialInstructions?: string | null;
  generatedAt: string; // ISO timestamp
}

export interface RecommendationResponsePayload {
  ngoId: string;
  totalCandidatesEvaluated: number;
  recommendedCount: number;
  recommendations: DonationRecommendationDTO[];
  generatedAt: string;
}
