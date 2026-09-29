"use client";

import { useQuery } from "@tanstack/react-query";
import type {
  AnalyticsTimeWindow,
  DailyTrendPoint,
  NgoAnalyticsSummary,
  PlatformAnalyticsSummary,
} from "../types/analytics.types";

export const analyticsQueryKeys = {
  all: ["analytics"] as const,
  platformSummary: (window: AnalyticsTimeWindow) =>
    [...analyticsQueryKeys.all, "platform", "summary", window] as const,
  platformTrends: (window: AnalyticsTimeWindow) =>
    [...analyticsQueryKeys.all, "platform", "trends", window] as const,
  ngoSummary: (window: AnalyticsTimeWindow, ngoId?: string) =>
    [...analyticsQueryKeys.all, "ngo", "summary", ngoId ?? "current", window] as const,
  ngoTrends: (window: AnalyticsTimeWindow, ngoId?: string) =>
    [...analyticsQueryKeys.all, "ngo", "trends", ngoId ?? "current", window] as const,
};

/**
 * Fetch platform-wide analytics summary metrics.
 */
export function usePlatformAnalytics(window: AnalyticsTimeWindow = "30d") {
  return useQuery<PlatformAnalyticsSummary>({
    queryKey: analyticsQueryKeys.platformSummary(window),
    queryFn: async (): Promise<PlatformAnalyticsSummary> => {
      const res = await fetch(`/api/analytics/platform/summary?window=${window}`);
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message || "Failed to load platform analytics.");
      }
      return json.data as PlatformAnalyticsSummary;
    },
    staleTime: 1000 * 60 * 5, // 5 minutes cache
  });
}

/**
 * Fetch platform-wide daily trend time-series data.
 */
export function usePlatformTrends(window: AnalyticsTimeWindow = "30d") {
  return useQuery<DailyTrendPoint[]>({
    queryKey: analyticsQueryKeys.platformTrends(window),
    queryFn: async (): Promise<DailyTrendPoint[]> => {
      const res = await fetch(`/api/analytics/platform/trends?window=${window}`);
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message || "Failed to load platform trend data.");
      }
      return (json.data as DailyTrendPoint[]) || [];
    },
    staleTime: 1000 * 60 * 5,
  });
}

/**
 * Fetch NGO-scoped operational analytics summary metrics.
 */
export function useNgoAnalytics(window: AnalyticsTimeWindow = "30d", ngoId?: string) {
  return useQuery<NgoAnalyticsSummary>({
    queryKey: analyticsQueryKeys.ngoSummary(window, ngoId),
    queryFn: async (): Promise<NgoAnalyticsSummary> => {
      const url = ngoId
        ? `/api/analytics/ngo/summary?window=${window}&ngoId=${encodeURIComponent(ngoId)}`
        : `/api/analytics/ngo/summary?window=${window}`;
      const res = await fetch(url);
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message || "Failed to load organization analytics.");
      }
      return json.data as NgoAnalyticsSummary;
    },
    staleTime: 1000 * 60 * 5,
  });
}

/**
 * Fetch NGO-scoped daily trend time-series data.
 */
export function useNgoTrends(window: AnalyticsTimeWindow = "30d", ngoId?: string) {
  return useQuery<DailyTrendPoint[]>({
    queryKey: analyticsQueryKeys.ngoTrends(window, ngoId),
    queryFn: async (): Promise<DailyTrendPoint[]> => {
      const url = ngoId
        ? `/api/analytics/ngo/trends?window=${window}&ngoId=${encodeURIComponent(ngoId)}`
        : `/api/analytics/ngo/trends?window=${window}`;
      const res = await fetch(url);
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message || "Failed to load organization trend data.");
      }
      return (json.data as DailyTrendPoint[]) || [];
    },
    staleTime: 1000 * 60 * 5,
  });
}
