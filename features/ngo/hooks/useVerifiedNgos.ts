"use client";

import { useQuery } from "@tanstack/react-query";
import type { ListPublicNgosResult } from "@/features/ngo/services/public-ngo.service";

export function useVerifiedNgos(search: string) {
  return useQuery<ListPublicNgosResult>({
    queryKey: ["ngos", "verified", search],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());

      const response = await fetch(`/api/ngos?${params.toString()}`);
      const json = (await response.json().catch(() => ({}))) as {
        data?: ListPublicNgosResult;
        error?: { message?: string };
      };

      if (!response.ok) {
        throw new Error(json.error?.message || "Unable to load verified NGOs.");
      }

      return json.data ?? { ngos: [], total: 0 };
    },
    staleTime: 60 * 1000,
  });
}
