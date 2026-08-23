"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Database } from "@/lib/database.types";

export type NgoGroupApplication =
  Database["public"]["Tables"]["volunteer_group_applications"]["Row"];
type Decision = "APPROVED" | "REJECTED" | "CHANGES_REQUESTED";

export function useNgoGroupApplications() {
  const queryClient = useQueryClient();
  const query = useQuery<{ applications: NgoGroupApplication[] }>({
    queryKey: ["ngo", "group-volunteer-applications"],
    queryFn: async () => {
      const response = await fetch("/api/ngo/group-volunteer-applications");
      const json = (await response.json().catch(() => ({}))) as {
        data?: { applications: NgoGroupApplication[] };
        error?: { message?: string };
      };
      if (!response.ok)
        throw new Error(json.error?.message || "Unable to load group applications.");
      return json.data ?? { applications: [] };
    },
  });
  const review = useMutation({
    mutationFn: async (input: {
      applicationId: string;
      decision: Decision;
      reviewNotes?: string;
    }) => {
      const response = await fetch(
        `/api/ngo/group-volunteer-applications/${input.applicationId}/review`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            decision: input.decision,
            reviewNotes: input.reviewNotes,
          }),
        },
      );
      const json = (await response.json().catch(() => ({}))) as {
        data?: unknown;
        error?: { message?: string };
      };
      if (!response.ok)
        throw new Error(json.error?.message || "Unable to update group application.");
      return json.data;
    },
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: ["ngo", "group-volunteer-applications"],
      }),
  });
  return { ...query, applications: query.data?.applications ?? [], review };
}
