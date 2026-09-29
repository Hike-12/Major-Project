/**
 * Strict TypeScript types for Resource Depletion and Stockout Forecasting.
 * Deterministic rate-based calculation ensuring strict unit safety.
 */

export type StockoutStatus = "NORMAL" | "ATTENTION" | "CRITICAL" | "INSUFFICIENT_DATA";

export type ForecastConfidence = "HIGH" | "MEDIUM" | "LIMITED" | "INSUFFICIENT";

export interface ResourceForecastDTO {
  resourceId: string;
  title: string;
  category: string;
  unit: string;
  totalReceived: number;
  allocatedQuantity: number;
  remainingQuantity: number;

  // Rate & Runway Metrics
  dailyDistributionRate: number; // unit per day
  estimatedRunwayDays: number | null; // null if zero velocity or insufficient data
  projectedStockoutDate: string | null; // ISO Date String (YYYY-MM-DD)

  // Status & Metadata
  status: StockoutStatus;
  confidence: ForecastConfidence;
  historicalWindowDays: number;
  distributionsCount: number;
  totalDistributedInWindow: number;

  // Evidence & Transparency
  evidence: string[];
  limitations?: string[];
  insufficientDataReason?: string;
  generatedAt: string;
}

export interface ForecastResponsePayload {
  ngoId: string;
  historicalWindowDays: number;
  totalResourcesEvaluated: number;
  criticalCount: number;
  attentionCount: number;
  normalCount: number;
  insufficientDataCount: number;
  forecasts: ResourceForecastDTO[];
  generatedAt: string;
}
