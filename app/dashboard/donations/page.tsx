import React from "react";
import { DonationForm, MyDonationsView } from "@/features/donations";

export const metadata = {
  title: "Donations — ResourceBridge",
  description: "Create and manage your donations.",
};

export default function DonationsPage(): React.JSX.Element {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold tracking-tight">Donations</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Share useful items with verified NGOs near the donation location.
        </p>
      </div>
      <section className="rounded-xl border border-border bg-card p-5 shadow-xs sm:p-8">
        <h2 className="mb-6 font-heading text-lg font-bold">Create a donation</h2>
        <DonationForm />
      </section>
      <section className="rounded-xl border border-border bg-card p-5 shadow-xs sm:p-8">
        <h2 className="mb-4 font-heading text-lg font-bold">My donations</h2>
        <MyDonationsView />
      </section>
    </div>
  );
}
