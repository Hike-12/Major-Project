"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

export type NgoApplicationStatus =
  "PENDING" | "APPROVED" | "REJECTED" | "CHANGES_REQUESTED";

export interface NgoVolunteerApplication {
  id: string;
  applicant_user_id: string;
  ngo_id: string;
  status: NgoApplicationStatus;
  full_name: string;
  email: string;
  phone: string;
  city: string;
  state_region: string;
  country: string;
  date_of_birth: string | null;
  gender: string | null;
  education_level: string;
  field_of_study: string | null;
  institution_name: string | null;
  currently_studying: boolean;
  current_course: string | null;
  occupation: string;
  organization_name: string | null;
  years_of_experience: number | null;
  languages: string[];
  certifications: Array<{ name: string; issuingOrganization: string; year: number }>;
  previous_volunteering: boolean;
  previous_organization_name: string | null;
  previous_role: string | null;
  previous_duration: string | null;
  previous_responsibilities: string | null;
  skills: string[];
  interests: string[];
  motivation: string;
  frequency: string;
  preferred_days: string[];
  preferred_times: string[];
  volunteering_mode: string;
  commitment: string;
  review_notes: string | null;
  created_at: string;
}

interface ApplicationsResponse {
  applications: NgoVolunteerApplication[];
}

export function useNgoVolunteerApplications() {
  const queryClient = useQueryClient();
  const query = useQuery<ApplicationsResponse>({
    queryKey: ["ngo", "volunteer-applications"],
    queryFn: async () => {
      const response = await fetch("/api/ngo/volunteer-applications");
      const json = (await response.json().catch(() => ({}))) as {
        data?: ApplicationsResponse;
        error?: { message?: string };
      };
      if (!response.ok)
        throw new Error(json.error?.message || "Unable to load applications.");
      return json.data ?? { applications: [] };
    },
    staleTime: 30 * 1000,
  });

  const review = useMutation({
    mutationFn: async (input: {
      applicationId: string;
      decision: Exclude<NgoApplicationStatus, "PENDING">;
      reviewNotes?: string;
    }) => {
      const response = await fetch(
        `/api/ngo/volunteer-applications/${input.applicationId}/review`,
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
        throw new Error(json.error?.message || "Unable to update application.");
      return json.data;
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["ngo", "volunteer-applications"] }),
  });

  return { ...query, applications: query.data?.applications ?? [], review };
}
