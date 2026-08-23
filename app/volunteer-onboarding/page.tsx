import React from "react";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/shell";
import { SoloVolunteerWizard } from "@/features/volunteers/components/SoloVolunteerWizard";
import { getAuthContext } from "@/features/auth/services/auth.service";

export const metadata = {
  title: "Find an NGO — ResourceBridge",
  description: "Browse verified NGOs and find a volunteering opportunity.",
};

export default async function VolunteerOnboardingPage(): Promise<React.JSX.Element> {
  try {
    await getAuthContext();
  } catch {
    redirect("/login?redirectTo=/volunteer-onboarding");
  }

  return (
    <AppShell>
      <SoloVolunteerWizard />
    </AppShell>
  );
}
