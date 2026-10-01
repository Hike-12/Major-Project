"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/lib/toast";
import type { MemberAvailabilityRecord } from "../types/availability.types";

const QUERY_KEY = ["member", "availability", "own"] as const;

async function fetchOwnAvailability(): Promise<MemberAvailabilityRecord> {
  const res = await fetch("/api/member/availability");
  if (!res.ok) {
    const json = await res.json().catch(() => ({}));
    throw new Error(
      (json as { error?: { message?: string } }).error?.message ||
        "Failed to load availability.",
    );
  }
  const json = (await res.json()) as { data: MemberAvailabilityRecord };
  return json.data;
}

async function updateAvailability(isOnline: boolean): Promise<{ isOnline: boolean }> {
  const res = await fetch("/api/member/availability", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ isOnline }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      (json as { error?: { message?: string } }).error?.message ||
        "Failed to update availability.",
    );
  }
  return (json as { data: { isOnline: boolean } }).data;
}

/**
 * Hook for a member to read and toggle their own online/offline status.
 *
 * - Fetches the persisted status on mount so login always reflects DB state.
 * - Optimistically updates the cache; reverts on API error.
 * - Shows a toast on error.
 */
export function useOwnAvailability() {
  const queryClient = useQueryClient();

  const query = useQuery<MemberAvailabilityRecord>({
    queryKey: QUERY_KEY,
    queryFn: fetchOwnAvailability,
    staleTime: 30 * 1000,
  });

  const mutation = useMutation({
    mutationFn: (isOnline: boolean) => updateAvailability(isOnline),

    // Optimistic update
    onMutate: async (isOnline: boolean) => {
      await queryClient.cancelQueries({ queryKey: QUERY_KEY });
      const previous = queryClient.getQueryData<MemberAvailabilityRecord>(QUERY_KEY);
      queryClient.setQueryData<MemberAvailabilityRecord>(QUERY_KEY, (old) =>
        old
          ? { ...old, isOnline }
          : { userId: "", isOnline, updatedAt: new Date().toISOString() },
      );
      return { previous };
    },

    // Rollback on error
    onError: (err: Error, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData<MemberAvailabilityRecord>(QUERY_KEY, context.previous);
      }
      toast.error(err.message || "Could not update availability. Please try again.");
    },

    onSuccess: (data) => {
      // Merge server response into cache
      queryClient.setQueryData<MemberAvailabilityRecord>(QUERY_KEY, (old) =>
        old ? { ...old, isOnline: data.isOnline } : undefined,
      );
    },
  });

  return {
    isOnline: query.data?.isOnline ?? false,
    updatedAt: query.data?.updatedAt ?? null,
    isLoading: query.isLoading,
    isUpdating: mutation.isPending,
    toggle: (next: boolean) => mutation.mutate(next),
    error: query.error,
  };
}
