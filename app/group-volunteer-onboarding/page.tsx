import React from "react";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/shell";
import { GroupVolunteerWizard } from "@/features/volunteers/components/GroupVolunteerWizard";
import { getAuthContext } from "@/features/auth/services/auth.service";

export const metadata = {
  title: "Group Volunteer Application — ResourceBridge",
  description: "Apply as a group to volunteer with a verified NGO.",
};

export default async function GroupVolunteerOnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ ngoId?: string }>;
}): Promise<React.JSX.Element> {
  try {
    await getAuthContext();
  } catch {
    redirect("/login?redirectTo=/group-volunteer-onboarding");
  }

  return (
    <AppShell>
      <GroupVolunteerWizard initialNgoId={(await searchParams).ngoId} />
    </AppShell>
  );
}
