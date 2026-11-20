/**
 * Type definitions for Beneficiary Urgency Scoring and Prioritization.
 * Implements the 3-factor weighted model:
 * U = 100 * (0.50 * S_recency + 0.35 * S_household + 0.15 * S_age)
 */

export type UrgencyTier = "CRITICAL" | "HIGH" | "MODERATE" | "COOLED_OFF";

export interface BeneficiaryUrgencyScoreBreakdown {
  recencyScore: number; // 0.0 to 1.0 (50% weight)
  householdScore: number; // 0.0 to 1.0 (35% weight)
  ageScore: number; // 0.0 to 1.0 (15% weight)
  compositeWeightedScore: number; // 0.0 to 1.0
  daysSinceLastAssistance: number | null; // null if unassisted
  lastCategoryReceived: string | null;
  lastDistributedAt: string | null;
}

export interface RankedBeneficiary {
  id: string;
  fullName: string;
  phone: string | null;
  city: string | null;
  address: string | null;
  householdSize: number;
  dateOfBirth: string | null;
  primaryAge: number | null;
  status: string;
  urgencyScore: number; // 0 to 100
  urgencyTier: UrgencyTier;
  rank: number;
  scoreBreakdown: BeneficiaryUrgencyScoreBreakdown;
  factualReasons: string[];
}

export interface RankedBeneficiariesResult {
  category: string | null;
  totalEvaluated: number;
  beneficiaries: RankedBeneficiary[];
  generatedAt: string;
}
