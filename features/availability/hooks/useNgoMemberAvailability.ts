"use client";

import { useQuery } from "@tanstack/react-query";
import type { NgoMemberAvailabilityResponse } from "../types/availability.types";

/**
 * Hook for fetching NGO member availability data (NGO Admin dashboard).
 * Polls every 30 seconds to keep the dashboard approximately live.
 */
export function useNgoMemberAvailability() {
  return useQuery<NgoMemberAvailabilityResponse & { isAdmin: boolean }>({
    queryKey: ["ngo", "members", "availability"],
    queryFn: async () => {
      const res = await fetch("/api/ngo/members/availability");
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(
          (json as { error?: { message?: string } }).error?.message ||
            "Failed to load member availability.",
        );
      }
      const json = (await res.json()) as {
        data: NgoMemberAvailabilityResponse & { isAdmin: boolean };
      };
      return json.data;
    },
    staleTime: 30 * 1000,
    refetchInterval: 30 * 1000, // lightweight polling — no new infrastructure required
  });
}
