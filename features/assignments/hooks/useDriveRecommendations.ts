"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/lib/toast";
import type { DriveRecommendationResult } from "../types/assignment.types";

/**
 * Hook to fetch AI recommendations for task/drive volunteers and confirm manual assignments.
 */
export function useDriveVolunteerRecommendations(driveId: string | null, enabled = true) {
  const queryClient = useQueryClient();

  const query = useQuery<DriveRecommendationResult>({
    queryKey: ["drive-volunteer-recommendations", driveId],
    queryFn: async () => {
      if (!driveId) throw new Error("Drive ID required.");
      const res = await fetch(`/api/ngo/drives/${driveId}/recommendations`);
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(
          json.error?.message || "Failed to load volunteer recommendations.",
        );
      }
      const json = await res.json();
      return json.data;
    },
    enabled: Boolean(driveId) && enabled,
    staleTime: 60 * 1000,
  });

  const assignMutation = useMutation({
    mutationFn: async ({
      volunteerUserIds,
      notes,
    }: {
      volunteerUserIds: string[];
      notes?: string;
    }) => {
      if (!driveId) throw new Error("Drive ID required.");
      const res = await fetch(`/api/ngo/drives/${driveId}/assign`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ volunteerUserIds, notes }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json.error?.message || "Failed to assign volunteers to drive.");
      }
      return json.data;
    },
    onSuccess: (data: { assigned_count?: number }) => {
      const count = data?.assigned_count ?? 1;
      toast.success(
        `Successfully assigned ${count} volunteer${count === 1 ? "" : "s"} to drive.`,
      );
      queryClient.invalidateQueries({
        queryKey: ["drive-volunteer-recommendations", driveId],
      });
      queryClient.invalidateQueries({ queryKey: ["ngo-drives"] });
      queryClient.invalidateQueries({ queryKey: ["drive-registrations", driveId] });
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
    assignVolunteers: assignMutation.mutateAsync,
    isAssigning: assignMutation.isPending,
  };
}
