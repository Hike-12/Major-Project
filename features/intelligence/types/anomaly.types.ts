/**
 * Strict TypeScript types for Operational Anomaly Detection.
 * Surfaces statistical outliers for human review (Advisory Only).
 */

export type AnomalyType =
  "DISTRIBUTION_VELOCITY_SPIKE" | "UNRECEIVED_CLAIM_LAG" | "RAPID_SUCCESSIVE_ASSISTANCE";

export type AnomalySeverity = "INFO" | "WARNING" | "HIGH";

export interface OperationalAnomalyDTO {
  id: string;
  type: AnomalyType;
  title: string;
  severity: AnomalySeverity;
  affectedEntityId: string;
  affectedEntityType: "RESOURCE" | "DONATION_CLAIM" | "BENEFICIARY" | "DISTRIBUTION";
  affectedEntityName: string;

  // Statistical Evidence
  observedValue: string | number;
  baselineValue: string | number;
  thresholdApplied: string | number;
  evidence: string[];
  suggestedReviewAction: string;

  timeWindowDescription: string;
  detectedAt: string; // ISO Timestamp
}

export interface AnomalyResponsePayload {
  scope: "NGO" | "PLATFORM";
  ngoId?: string;
  totalAnomaliesFound: number;
  severityCounts: {
    info: number;
    warning: number;
    high: number;
  };
  anomalies: OperationalAnomalyDTO[];
  generatedAt: string;
}
