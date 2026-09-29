"use client";

import { useQuery } from "@tanstack/react-query";
import type { ForecastResponsePayload } from "../types/forecast.types";

export const forecastKeys = {
  all: ["intelligence", "forecasts"] as const,
  list: (ngoId?: string, windowDays?: number) =>
    [...forecastKeys.all, ngoId ?? "current", windowDays ?? 30] as const,
  detail: (resourceId: string, windowDays?: number) =>
    [...forecastKeys.all, "resource", resourceId, windowDays ?? 30] as const,
};

export function useResourceForecasts(options?: {
  ngoId?: string;
  windowDays?: number;
  resourceId?: string;
  enabled?: boolean;
}) {
  const { ngoId, windowDays = 30, resourceId, enabled = true } = options || {};

  return useQuery<ForecastResponsePayload>({
    queryKey: resourceId
      ? forecastKeys.detail(resourceId, windowDays)
      : forecastKeys.list(ngoId, windowDays),
    queryFn: async (): Promise<ForecastResponsePayload> => {
      const params = new URLSearchParams();
      if (ngoId) params.set("ngoId", ngoId);
      if (windowDays) params.set("windowDays", windowDays.toString());
      if (resourceId) params.set("resourceId", resourceId);

      const res = await fetch(`/api/intelligence/forecasts?${params.toString()}`);
      const json = await res.json();
      if (!res.ok) {
        throw new Error(
          json.error?.message || "Failed to load resource depletion forecasts.",
        );
      }
      return json.data as ForecastResponsePayload;
    },
    staleTime: 1000 * 60 * 5, // 5 minutes cache
    enabled,
  });
}
