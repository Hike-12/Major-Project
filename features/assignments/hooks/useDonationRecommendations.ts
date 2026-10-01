"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/lib/toast";
import type { DonationRecommendationResult } from "../types/assignment.types";

/**
 * Hook to fetch AI recommendations for donation collectors and confirm manual assignment.
 */
export function useDonationCollectorRecommendations(
  donationId: string | null,
  enabled = true,
) {
  const queryClient = useQueryClient();

  const query = useQuery<DonationRecommendationResult>({
    queryKey: ["donation-recommendations", donationId],
    queryFn: async () => {
      if (!donationId) throw new Error("Donation ID required.");
      const res = await fetch(`/api/ngo/donations/${donationId}/recommendations`);
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json.error?.message || "Failed to load member recommendations.");
      }
      const json = await res.json();
      return json.data;
    },
    enabled: Boolean(donationId) && enabled,
    staleTime: 60 * 1000,
  });

  const assignMutation = useMutation({
    mutationFn: async ({
      memberUserId,
      notes,
    }: {
      memberUserId: string;
      notes?: string;
    }) => {
      if (!donationId) throw new Error("Donation ID required.");
      const res = await fetch(`/api/ngo/donations/${donationId}/assign`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ memberUserId, notes }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json.error?.message || "Failed to assign donation collector.");
      }
      return json.data;
    },
    onSuccess: () => {
      toast.success("Collector assigned successfully.");
      queryClient.invalidateQueries({ queryKey: ["ngo-donation-claims"] });
      queryClient.invalidateQueries({
        queryKey: ["donation-recommendations", donationId],
      });
      queryClient.invalidateQueries({ queryKey: ["member-assignments"] });
      queryClient.invalidateQueries({ queryKey: ["ngo", "members", "availability"] });
    },
    onError: (err: Error) => {
      toast.error(err.message);
    },
  });

  return {
    data: query.data,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    assignCollector: assignMutation.mutateAsync,
    isAssigning: assignMutation.isPending,
  };
}
