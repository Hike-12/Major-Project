"use client";

import { useMutation } from "@tanstack/react-query";
import type { GroupVolunteerApplicationInput } from "@/features/volunteers/schemas/group-application.schema";

interface SubmittedGroupApplication {
  id: string;
  ngo_id: string;
  status: "PENDING";
  group_name: string;
  group_size: number;
  created_at: string;
}

export function useSubmitGroupApplication() {
  return useMutation<SubmittedGroupApplication, Error, GroupVolunteerApplicationInput>({
    mutationFn: async (payload) => {
      const response = await fetch("/api/volunteer/group-applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await response.json().catch(() => ({}))) as {
        data?: SubmittedGroupApplication;
        error?: { message?: string };
      };
      if (!response.ok)
        throw new Error(json.error?.message || "Unable to submit group application.");
      if (!json.data) throw new Error("The application response was incomplete.");
      return json.data;
    },
  });
}
