"use client";

import { useMutation } from "@tanstack/react-query";
import type { SoloVolunteerApplicationInput } from "@/features/volunteers/schemas/solo-application.schema";
import type { SubmittedVolunteerApplication } from "@/features/volunteers/types/solo-application.types";

export function useSubmitSoloApplication() {
  return useMutation<SubmittedVolunteerApplication, Error, SoloVolunteerApplicationInput>(
    {
      mutationFn: async (payload) => {
        const response = await fetch("/api/volunteer/applications", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const json = (await response.json().catch(() => ({}))) as {
          data?: SubmittedVolunteerApplication;
          error?: { message?: string };
        };

        if (!response.ok) {
          throw new Error(json.error?.message || "Unable to submit your application.");
        }
        if (!json.data) throw new Error("The application response was incomplete.");
        return json.data;
      },
    },
  );
}
