"use client";

import { useQuery } from "@tanstack/react-query";
import type { RecommendationResponsePayload } from "../types/recommendation.types";

export const recommendationKeys = {
  all: ["intelligence", "recommendations"] as const,
  list: (ngoId?: string, minScore?: number) =>
    [...recommendationKeys.all, ngoId ?? "current", minScore ?? 20] as const,
};

export function useDonationRecommendations(options?: {
  ngoId?: string;
  minScore?: number;
  limit?: number;
  enabled?: boolean;
}) {
  const { ngoId, minScore = 20, limit = 10, enabled = true } = options || {};

  return useQuery<RecommendationResponsePayload>({
    queryKey: recommendationKeys.list(ngoId, minScore),
    queryFn: async (): Promise<RecommendationResponsePayload> => {
      const params = new URLSearchParams();
      if (ngoId) params.set("ngoId", ngoId);
      if (minScore) params.set("minScore", minScore.toString());
      if (limit) params.set("limit", limit.toString());

      const res = await fetch(`/api/intelligence/recommendations?${params.toString()}`);
      const json = await res.json();
      if (!res.ok) {
        throw new Error(
          json.error?.message || "Failed to load donation recommendations.",
        );
      }
      return json.data as RecommendationResponsePayload;
    },
    staleTime: 1000 * 60 * 3, // 3 minutes cache for recommendations
    enabled,
  });
}
