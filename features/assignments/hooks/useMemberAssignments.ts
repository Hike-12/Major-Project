"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/lib/toast";
import type { AssignmentStatus, MemberAssignmentDetail } from "../types/assignment.types";

/**
 * Hook to view and update the logged-in member's assignments.
 */
export function useMemberAssignments() {
  const queryClient = useQueryClient();

  const query = useQuery<MemberAssignmentDetail[]>({
    queryKey: ["member-assignments"],
    queryFn: async () => {
      const res = await fetch("/api/member/assignments");
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json.error?.message || "Failed to load assignments.");
      }
      const json = await res.json();
      return json.data || [];
    },
    staleTime: 30 * 1000,
    refetchInterval: 30 * 1000, // Lightweight polling to sync updates
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({
      assignmentId,
      status,
      notes,
    }: {
      assignmentId: string;
      status: AssignmentStatus;
      notes?: string;
    }) => {
      const res = await fetch(`/api/member/assignments/${assignmentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, notes }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json.error?.message || "Failed to update assignment status.");
      }
      return json.data;
    },
    onSuccess: () => {
      toast.success("Assignment status updated.");
      queryClient.invalidateQueries({ queryKey: ["member-assignments"] });
      queryClient.invalidateQueries({ queryKey: ["ngo-donation-claims"] });
      queryClient.invalidateQueries({ queryKey: ["ngo", "members", "availability"] });
    },
    onError: (err: Error) => {
      toast.error(err.message);
    },
  });

  return {
    assignments: query.data || [],
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    updateStatus: updateStatusMutation.mutateAsync,
    isUpdating: updateStatusMutation.isPending,
  };
}
