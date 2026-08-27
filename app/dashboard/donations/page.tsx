import React from "react";
import { DonationWizard, MyDonationsView } from "@/features/donations";

export const metadata = {
  title: "Donations — ResourceBridge",
  description: "Create and manage your donations.",
};

export default function DonationsPage(): React.JSX.Element {
  return (
    <div className="space-y-10">
      <div>
        <h1 className="font-heading text-2xl font-bold tracking-tight">Donations</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Share useful items with verified NGOs near the donation location.
        </p>
      </div>

      <section>
        <h2 className="mb-4 font-heading text-lg font-bold">Create a donation</h2>
        <DonationWizard />
      </section>

      <section>
        <h2 className="mb-4 font-heading text-lg font-bold">My donations</h2>
        <MyDonationsView />
      </section>
    </div>
  );
}
