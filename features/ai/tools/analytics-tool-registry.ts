import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import type { AiToolDefinition } from "../types/ai-provider.types";
import { generateNgoResourceForecasts } from "@/features/intelligence/services/resource-forecaster.service";
import { generateDonationRecommendations } from "@/features/intelligence/services/recommendation-matcher.service";
import { detectOperationalAnomalies } from "@/features/intelligence/services/anomaly-detector.service";

/**
 * Tool definitions exposed to Groq Qwen 3.8 27B model for function calling.
 */
export const ANALYTICS_TOOL_DEFINITIONS: AiToolDefinition[] = [
  {
    type: "function",
    function: {
      name: "get_ngo_summary",
      description:
        "Fetches verified operational KPIs for the organization (intake conversion, remaining inventory, distributions, assisted beneficiaries).",
      parameters: {
        type: "object",
        properties: {
          windowDays: {
            type: "number",
            description: "Observation window in days (default 30, e.g. 7, 30, 90).",
          },
        },
        additionalProperties: false,
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_ngo_inventory_forecasts",
      description:
        "Fetches deterministic stockout forecasts and estimated runway days for the organization's active inventory.",
      parameters: {
        type: "object",
        properties: {
          windowDays: {
            type: "number",
            description: "Historical observation window (default 30).",
          },
        },
        additionalProperties: false,
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_ngo_recommendations",
      description:
        "Fetches top recommended available donations ranked by proximity, category need, and urgency.",
      parameters: {
        type: "object",
        properties: {
          limit: {
            type: "number",
            description: "Maximum number of recommendations to retrieve (default 5).",
          },
        },
        additionalProperties: false,
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_operational_anomalies",
      description:
        "Retrieves detected operational review items such as distribution velocity spikes or stalled intakes.",
      parameters: {
        type: "object",
        properties: {
          windowDays: {
            type: "number",
            description: "Observation window in days (default 30).",
          },
        },
        additionalProperties: false,
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_platform_summary",
      description:
        "Fetches platform-wide aggregations across all verified NGOs, active donations, and relief programs (Platform Admin only).",
      parameters: {
        type: "object",
        properties: {
          windowDays: {
            type: "number",
            description: "Observation window in days (default 30).",
          },
        },
        additionalProperties: false,
      },
    },
  },
];

export interface ToolExecutionContext {
  supabase: SupabaseClient<Database>;
  ngoId?: string;
  isPlatformAdmin: boolean;
}

/**
 * Secure Server-Side Tool Execution Router.
 * Injects authenticated tenant context and enforces strict authorization.
 */
export async function executeAnalyticsTool(
  toolName: string,
  rawArguments: string,
  context: ToolExecutionContext,
): Promise<{ success: boolean; data: unknown; error?: string }> {
  const { supabase, ngoId, isPlatformAdmin } = context;

  let args: Record<string, unknown> = {};
  try {
    args = rawArguments ? JSON.parse(rawArguments) : {};
  } catch {
    args = {};
  }

  const windowDays =
    typeof args.windowDays === "number" ? Math.min(90, Math.max(1, args.windowDays)) : 30;

  try {
    switch (toolName) {
      case "get_ngo_summary": {
        if (!ngoId) {
          return {
            success: false,
            data: null,
            error: "NGO context is required for organization summary.",
          };
        }
        const { data, error } = await supabase.rpc("get_ngo_analytics_kpis", {
          p_ngo_id: ngoId,
          p_days: windowDays,
        });
        if (error) throw error;
        return { success: true, data };
      }

      case "get_ngo_inventory_forecasts": {
        if (!ngoId) {
          return {
            success: false,
            data: null,
            error: "NGO context is required for inventory forecasts.",
          };
        }
        const payload = await generateNgoResourceForecasts(supabase, ngoId, windowDays);
        return {
          success: true,
          data: {
            totalEvaluated: payload.totalResourcesEvaluated,
            criticalCount: payload.criticalCount,
            attentionCount: payload.attentionCount,
            forecasts: payload.forecasts.slice(0, 8), // compact list for LLM context
          },
        };
      }

      case "get_ngo_recommendations": {
        if (!ngoId) {
          return {
            success: false,
            data: null,
            error: "NGO context is required for recommendations.",
          };
        }
        const limit =
          typeof args.limit === "number" ? Math.min(10, Math.max(1, args.limit)) : 5;
        const payload = await generateDonationRecommendations(supabase, ngoId, limit);
        return {
          success: true,
          data: {
            recommendedCount: payload.recommendedCount,
            recommendations: payload.recommendations.map((r) => ({
              title: r.title,
              category: r.category,
              quantity: `${r.quantity} ${r.unit}`,
              matchScore: `${r.matchScore}%`,
              distance: r.distanceKm ? `${r.distanceKm.toFixed(1)} km` : "estimated",
              evidence: r.evidence,
            })),
          },
        };
      }

      case "get_operational_anomalies": {
        const payload = await detectOperationalAnomalies(supabase, {
          ngoId: ngoId || undefined,
          windowDays,
          isPlatformAdmin,
        });
        return {
          success: true,
          data: {
            totalFound: payload.totalAnomaliesFound,
            severityCounts: payload.severityCounts,
            anomalies: payload.anomalies.map((a) => ({
              type: a.type,
              severity: a.severity,
              entity: a.affectedEntityName,
              evidence: a.evidence,
            })),
          },
        };
      }

      case "get_platform_summary": {
        if (!isPlatformAdmin) {
          return {
            success: false,
            data: null,
            error: "Access denied: Platform Admin required.",
          };
        }
        const { data, error } = await supabase.rpc("get_platform_analytics_kpis", {
          p_days: windowDays,
        });
        if (error) throw error;
        return { success: true, data };
      }

      default:
        return {
          success: false,
          data: null,
          error: `Unrecognized analytics tool: ${toolName}`,
        };
    }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Tool execution failed";
    return { success: false, data: null, error: msg };
  }
}
