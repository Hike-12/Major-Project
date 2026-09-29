"use client";

import { useQuery } from "@tanstack/react-query";
import type { AnomalyResponsePayload, AnomalySeverity } from "../types/anomaly.types";

export const anomalyKeys = {
  all: ["intelligence", "anomalies"] as const,
  list: (ngoId?: string, severity?: AnomalySeverity | "ALL", windowDays?: number) =>
    [
      ...anomalyKeys.all,
      ngoId ?? "platform",
      severity ?? "ALL",
      windowDays ?? 30,
    ] as const,
};

export function useOperationalAnomalies(options?: {
  ngoId?: string;
  severity?: AnomalySeverity | "ALL";
  windowDays?: number;
  enabled?: boolean;
}) {
  const { ngoId, severity = "ALL", windowDays = 30, enabled = true } = options || {};

  return useQuery<AnomalyResponsePayload>({
    queryKey: anomalyKeys.list(ngoId, severity, windowDays),
    queryFn: async (): Promise<AnomalyResponsePayload> => {
      const params = new URLSearchParams();
      if (ngoId) params.set("ngoId", ngoId);
      if (severity && severity !== "ALL") params.set("severity", severity);
      if (windowDays) params.set("windowDays", windowDays.toString());

      const res = await fetch(`/api/intelligence/anomalies?${params.toString()}`);
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message || "Failed to load operational anomalies.");
      }
      return json.data as AnomalyResponsePayload;
    },
    staleTime: 1000 * 60 * 3, // 3 minutes cache
    enabled,
  });
}
