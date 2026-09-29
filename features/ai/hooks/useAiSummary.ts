"use client";

import { useQuery } from "@tanstack/react-query";
import type {
  ExecutiveSummaryRequestPayload,
  ExecutiveSummaryResponsePayload,
} from "../types/ai-summary.types";

export const aiSummaryKeys = {
  all: ["ai", "summary"] as const,
  detail: (scope: "PLATFORM" | "NGO", ngoId?: string, windowDays?: number) =>
    [...aiSummaryKeys.all, scope, ngoId ?? "current", windowDays ?? 30] as const,
};

export function useAiExecutiveSummary(
  request: ExecutiveSummaryRequestPayload,
  options?: { enabled?: boolean },
) {
  const { scope, ngoId, windowDays = 30 } = request;

  return useQuery<ExecutiveSummaryResponsePayload>({
    queryKey: aiSummaryKeys.detail(scope, ngoId, windowDays),
    queryFn: async (): Promise<ExecutiveSummaryResponsePayload> => {
      const res = await fetch("/api/ai/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scope, ngoId, windowDays }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message || "Failed to load AI executive summary.");
      }
      return json.data as ExecutiveSummaryResponsePayload;
    },
    staleTime: 1000 * 60 * 10, // 10 minutes cache
    enabled: options?.enabled ?? true,
  });
}
