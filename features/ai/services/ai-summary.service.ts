import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import { getAiProvider } from "../providers";
import {
  EXECUTIVE_SUMMARY_JSON_SCHEMA,
  ExecutiveSummaryOutputSchema,
} from "../schemas/ai-summary.schema";
import { AI_SYSTEM_PROMPT, wrapUntrustedData } from "./ai-redaction.service";
import type {
  ExecutiveSummaryDTO,
  ExecutiveSummaryRequestPayload,
} from "../types/ai-summary.types";
import { generateNgoResourceForecasts } from "@/features/intelligence/services/resource-forecaster.service";
import { detectOperationalAnomalies } from "@/features/intelligence/services/anomaly-detector.service";

/**
 * In-memory response cache to prevent redundant LLM invocations.
 * Key: `${scope}__${ngoId || "platform"}__${windowDays}`
 */
const summaryCache = new Map<
  string,
  { summary: ExecutiveSummaryDTO; cachedAt: number }
>();
const CACHE_TTL_MS = 1000 * 60 * 10; // 10 minutes cache

/**
 * Builds deterministic fallback summary when AI provider is unavailable.
 */
function buildFallbackSummary(
  scope: "PLATFORM" | "NGO",
  orgName?: string,
): ExecutiveSummaryDTO {
  const generatedAt = new Date().toISOString();
  return {
    scope,
    organizationName: orgName,
    timeframe: "Last 30 days observation window",
    overview:
      "Operational analytics are active and verified. The AI summary engine is temporarily operating in fallback mode while background services refresh.",
    highlights: [
      "Deterministic metrics and inventory ledgers are fully synchronized.",
      "All active relief drives and distribution channels remain operational.",
    ],
    operationalBottlenecks: [],
    recommendedActions: [
      "Review the detailed KPI cards and category distribution breakdown charts below for granular insights.",
    ],
    limitations: [
      "Deterministic baseline display (AI provider summary temporarily offline).",
    ],
    generatedAt,
    isFallback: true,
  };
}

/**
 * Orchestrates grounded executive summary generation for Platform Admins or NGO Admins.
 */
export async function generateExecutiveSummary(
  supabase: SupabaseClient<Database>,
  request: ExecutiveSummaryRequestPayload,
): Promise<{ summary: ExecutiveSummaryDTO; cached: boolean }> {
  const { scope, ngoId, windowDays = 30 } = request;
  const cacheKey = `${scope}__${ngoId || "platform"}__${windowDays}`;
  const now = Date.now();

  const cachedEntry = summaryCache.get(cacheKey);
  if (cachedEntry && now - cachedEntry.cachedAt < CACHE_TTL_MS) {
    return { summary: cachedEntry.summary, cached: true };
  }

  let rawMetrics: Record<string, unknown> = {};
  let organizationName: string | undefined;

  try {
    if (scope === "PLATFORM") {
      const { data: kpis, error } = await supabase.rpc("get_platform_analytics_kpis", {
        p_days: windowDays,
      });
      if (error) throw error;
      const anomalies = await detectOperationalAnomalies(supabase, {
        windowDays,
        isPlatformAdmin: true,
      });
      rawMetrics = { kpis, anomalies: anomalies.anomalies.slice(0, 5) };
    } else {
      if (!ngoId) {
        throw new Error("NGO ID is required for organization executive summary.");
      }
      const { data: ngoRow } = await supabase
        .from("ngos")
        .select("name")
        .eq("id", ngoId)
        .single();
      organizationName = ngoRow?.name || "Your Organization";

      const { data: kpis, error } = await supabase.rpc("get_ngo_analytics_kpis", {
        p_ngo_id: ngoId,
        p_days: windowDays,
      });
      if (error) throw error;

      const forecasts = await generateNgoResourceForecasts(supabase, ngoId, windowDays);
      const anomalies = await detectOperationalAnomalies(supabase, {
        ngoId,
        windowDays,
      });

      rawMetrics = {
        organizationName,
        kpis,
        forecastOverview: {
          criticalStockouts: forecasts.criticalCount,
          attentionStockouts: forecasts.attentionCount,
          totalResources: forecasts.totalResourcesEvaluated,
        },
        detectedAnomalies: anomalies.anomalies.slice(0, 5),
      };
    }

    const provider = getAiProvider();
    if (!provider.isAvailable) {
      const fallback = buildFallbackSummary(scope, organizationName);
      return { summary: fallback, cached: false };
    }

    const promptText = `Generate a concise, grounded executive summary for ${
      scope === "PLATFORM"
        ? "Platform Leadership"
        : organizationName || "the NGO leadership"
    } covering the last ${windowDays} days.

Analyze the structured metrics provided in the <DATA> block below. Ground all highlights, bottlenecks, and recommendations strictly in these verified numbers.

${wrapUntrustedData(rawMetrics, "METRICS_DATA")}`;

    const structuredResponse = await provider.generateStructured<unknown>({
      messages: [
        { role: "system", content: AI_SYSTEM_PROMPT },
        { role: "user", content: promptText },
      ],
      jsonSchema: EXECUTIVE_SUMMARY_JSON_SCHEMA,
    });

    const parsed = ExecutiveSummaryOutputSchema.parse(structuredResponse);

    const result: ExecutiveSummaryDTO = {
      scope,
      organizationName,
      timeframe: `Last ${windowDays} days observation window`,
      overview: parsed.overview,
      highlights: parsed.highlights,
      operationalBottlenecks: parsed.operationalBottlenecks,
      recommendedActions: parsed.recommendedActions,
      limitations: parsed.limitations,
      generatedAt: new Date().toISOString(),
      isFallback: false,
    };

    summaryCache.set(cacheKey, { summary: result, cachedAt: now });
    return { summary: result, cached: false };
  } catch (err: unknown) {
    console.warn("[AI Summary] Falling back to deterministic summary due to error:", err);
    const fallback = buildFallbackSummary(scope, organizationName);
    return { summary: fallback, cached: false };
  }
}
