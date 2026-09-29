import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import type {
  ForecastConfidence,
  ForecastResponsePayload,
  ResourceForecastDTO,
  StockoutStatus,
} from "../types/forecast.types";

export const FORECAST_THRESHOLDS = {
  MIN_WINDOW_DAYS: 7,
  CRITICAL_RUNWAY_DAYS: 3,
  ATTENTION_RUNWAY_DAYS: 7,
} as const;

interface ResourceDistributionAggregation {
  totalDistributed: number;
  distributionCount: number;
  firstDistributedAt: string | null;
  lastDistributedAt: string | null;
}

/**
 * Calculates deterministic depletion metrics for a single resource item.
 */
export function calculateResourceDepletion(
  resourceId: string,
  title: string,
  category: string,
  unit: string,
  totalReceived: number,
  allocatedQuantity: number,
  distributionStats: ResourceDistributionAggregation | undefined,
  windowDays: number,
  now: Date = new Date(),
): ResourceForecastDTO {
  const remainingQuantity = Math.max(0, totalReceived - allocatedQuantity);
  const totalDistributed = distributionStats ? distributionStats.totalDistributed : 0;
  const distributionCount = distributionStats ? distributionStats.distributionCount : 0;

  const generatedAt = now.toISOString();

  // Case 1: Stock is already fully exhausted
  if (remainingQuantity === 0) {
    return {
      resourceId,
      title,
      category,
      unit,
      totalReceived,
      allocatedQuantity,
      remainingQuantity: 0,
      dailyDistributionRate: 0,
      estimatedRunwayDays: 0,
      projectedStockoutDate: now.toISOString().split("T")[0],
      status: "CRITICAL",
      confidence: "HIGH",
      historicalWindowDays: windowDays,
      distributionsCount: distributionCount,
      totalDistributedInWindow: totalDistributed,
      evidence: [
        `Inventory stock is fully exhausted (0 ${unit} remaining).`,
        `All ${totalReceived} ${unit} have been allocated or distributed.`,
      ],
      generatedAt,
    };
  }

  // Case 2: Insufficient distribution history
  if (!distributionStats || distributionCount === 0 || totalDistributed <= 0) {
    return {
      resourceId,
      title,
      category,
      unit,
      totalReceived,
      allocatedQuantity,
      remainingQuantity,
      dailyDistributionRate: 0,
      estimatedRunwayDays: null,
      projectedStockoutDate: null,
      status: "INSUFFICIENT_DATA",
      confidence: "INSUFFICIENT",
      historicalWindowDays: windowDays,
      distributionsCount: 0,
      totalDistributedInWindow: 0,
      insufficientDataReason: `No distributions logged for ${category} (${unit}) in the last ${windowDays} days.`,
      evidence: [
        `${remainingQuantity} ${unit} available in active inventory.`,
        "Depletion forecast requires at least one distribution event in the observation window.",
      ],
      limitations: ["Insufficient historical distribution velocity to project stockout."],
      generatedAt,
    };
  }

  // Case 3: Calculate daily distribution velocity and runway
  const daysInObservation = Math.max(1, windowDays);
  const dailyDistributionRate = parseFloat(
    (totalDistributed / daysInObservation).toFixed(2),
  );

  if (dailyDistributionRate <= 0) {
    return {
      resourceId,
      title,
      category,
      unit,
      totalReceived,
      allocatedQuantity,
      remainingQuantity,
      dailyDistributionRate: 0,
      estimatedRunwayDays: null,
      projectedStockoutDate: null,
      status: "INSUFFICIENT_DATA",
      confidence: "LIMITED",
      historicalWindowDays: windowDays,
      distributionsCount: distributionCount,
      totalDistributedInWindow: totalDistributed,
      insufficientDataReason: "Distribution rate is below measurable threshold.",
      evidence: [`${remainingQuantity} ${unit} available in active inventory.`],
      generatedAt,
    };
  }

  const rawRunwayDays = remainingQuantity / dailyDistributionRate;
  const estimatedRunwayDays = Math.max(0, Math.round(rawRunwayDays));

  // Compute Projected Stockout Date (YYYY-MM-DD)
  const stockoutDateObj = new Date(now.getTime() + estimatedRunwayDays * 86400000);
  const projectedStockoutDate = stockoutDateObj.toISOString().split("T")[0];

  // Determine Status & Confidence
  let status: StockoutStatus = "NORMAL";
  if (estimatedRunwayDays <= FORECAST_THRESHOLDS.CRITICAL_RUNWAY_DAYS) {
    status = "CRITICAL";
  } else if (estimatedRunwayDays <= FORECAST_THRESHOLDS.ATTENTION_RUNWAY_DAYS) {
    status = "ATTENTION";
  }

  let confidence: ForecastConfidence = "MEDIUM";
  if (distributionCount >= 5 && windowDays >= 14) {
    confidence = "HIGH";
  } else if (distributionCount < 2) {
    confidence = "LIMITED";
  }

  const evidence: string[] = [
    `${totalDistributed.toFixed(1)} ${unit} distributed over last ${windowDays} days across ${distributionCount} transactions.`,
    `Current distribution velocity: ~${dailyDistributionRate} ${unit}/day.`,
    `Remaining stock: ${remainingQuantity} ${unit} (~${estimatedRunwayDays} days of supply at current rate).`,
  ];

  const limitations: string[] = [];
  if (confidence === "LIMITED") {
    limitations.push(
      "Based on fewer than 2 distribution records; velocity may fluctuate.",
    );
  }

  return {
    resourceId,
    title,
    category,
    unit,
    totalReceived,
    allocatedQuantity,
    remainingQuantity,
    dailyDistributionRate,
    estimatedRunwayDays,
    projectedStockoutDate,
    status,
    confidence,
    historicalWindowDays: windowDays,
    distributionsCount: distributionCount,
    totalDistributedInWindow: totalDistributed,
    evidence,
    limitations: limitations.length > 0 ? limitations : undefined,
    generatedAt,
  };
}

/**
 * Generates stockout and depletion forecasts for all inventory items of an NGO.
 */
export async function generateNgoResourceForecasts(
  supabase: SupabaseClient<Database>,
  ngoId: string,
  windowDays = 30,
  targetResourceId?: string,
): Promise<ForecastResponsePayload> {
  const windowStart = new Date(Date.now() - windowDays * 86400000).toISOString();

  // 1. Fetch NGO Resources
  let query = supabase
    .from("ngo_resources")
    .select(
      "id, title, category, unit, quantity, allocated_quantity, status, received_at",
    )
    .eq("ngo_id", ngoId);

  if (targetResourceId) {
    query = query.eq("id", targetResourceId);
  }

  const { data: resources, error: resError } = await query;
  if (resError || !resources) {
    throw new Error(`Failed to fetch inventory resources for NGO ${ngoId}`);
  }

  // 2. Fetch Distributions in Observation Window (Categorized strictly by resource_id and category+unit)
  const { data: distributions, error: distError } = await supabase
    .from("resource_distributions")
    .select("resource_id, category, unit, quantity, distributed_at")
    .eq("ngo_id", ngoId)
    .gte("distributed_at", windowStart);

  if (distError) {
    throw new Error(`Failed to fetch distribution history for NGO ${ngoId}`);
  }

  // Group distributions by resource_id, and also by category+unit as fallback
  const distributionsByResourceId = new Map<string, ResourceDistributionAggregation>();
  const distributionsByCategoryUnit = new Map<string, ResourceDistributionAggregation>();

  (distributions || []).forEach((d) => {
    const qty = Number(d.quantity || 0);
    const catUnitKey = `${(d.category || "").trim().toUpperCase()}__${(d.unit || "").trim().toLowerCase()}`;

    // By Resource ID
    if (d.resource_id) {
      const current = distributionsByResourceId.get(d.resource_id) || {
        totalDistributed: 0,
        distributionCount: 0,
        firstDistributedAt: null,
        lastDistributedAt: null,
      };
      current.totalDistributed += qty;
      current.distributionCount += 1;
      distributionsByResourceId.set(d.resource_id, current);
    }

    // By Category + Unit
    const currentCat = distributionsByCategoryUnit.get(catUnitKey) || {
      totalDistributed: 0,
      distributionCount: 0,
      firstDistributedAt: null,
      lastDistributedAt: null,
    };
    currentCat.totalDistributed += qty;
    currentCat.distributionCount += 1;
    distributionsByCategoryUnit.set(catUnitKey, currentCat);
  });

  // 3. Compute forecast per resource item
  const forecasts: ResourceForecastDTO[] = [];
  let criticalCount = 0;
  let attentionCount = 0;
  let normalCount = 0;
  let insufficientDataCount = 0;

  for (const r of resources) {
    const catUnitKey = `${(r.category || "").trim().toUpperCase()}__${(r.unit || "").trim().toLowerCase()}`;
    const distStats =
      distributionsByResourceId.get(r.id) || distributionsByCategoryUnit.get(catUnitKey);

    const forecast = calculateResourceDepletion(
      r.id,
      r.title,
      r.category,
      r.unit,
      Number(r.quantity || 0),
      Number(r.allocated_quantity || 0),
      distStats,
      windowDays,
    );

    if (forecast.status === "CRITICAL") criticalCount++;
    else if (forecast.status === "ATTENTION") attentionCount++;
    else if (forecast.status === "NORMAL") normalCount++;
    else insufficientDataCount++;

    forecasts.push(forecast);
  }

  // Sort: CRITICAL first, then ATTENTION, then NORMAL, then INSUFFICIENT_DATA
  const statusPriority: Record<StockoutStatus, number> = {
    CRITICAL: 0,
    ATTENTION: 1,
    NORMAL: 2,
    INSUFFICIENT_DATA: 3,
  };
  forecasts.sort((a, b) => statusPriority[a.status] - statusPriority[b.status]);

  return {
    ngoId,
    historicalWindowDays: windowDays,
    totalResourcesEvaluated: forecasts.length,
    criticalCount,
    attentionCount,
    normalCount,
    insufficientDataCount,
    forecasts,
    generatedAt: new Date().toISOString(),
  };
}
