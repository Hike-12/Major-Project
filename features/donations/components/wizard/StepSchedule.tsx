"use client";

import React from "react";
import type { DonationDraft } from "../../types/donation-wizard.types";

interface StepScheduleProps {
  draft: DonationDraft;
  update: <K extends keyof DonationDraft>(key: K, value: DonationDraft[K]) => void;
}

export function StepSchedule({ draft, update }: StepScheduleProps): React.JSX.Element {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="font-heading text-lg font-bold text-foreground">
          Step 3: Availability &amp; Logistics
        </h3>
        <p className="mt-1 text-xs text-muted-foreground">
          Specify the pickup time window and any instructions for the NGO logistics team.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-1.5 text-sm font-medium text-foreground">
          <span>Available From *</span>
          <input
            type="datetime-local"
            required
            value={draft.availableFrom}
            onChange={(e) => update("availableFrom", e.target.value)}
            className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </label>

        <label className="space-y-1.5 text-sm font-medium text-foreground">
          <span>Available Until *</span>
          <input
            type="datetime-local"
            required
            value={draft.availableUntil}
            onChange={(e) => update("availableUntil", e.target.value)}
            className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </label>

        <label className="space-y-1.5 text-sm font-medium text-foreground sm:col-span-2">
          <span>Item Expiry Date &amp; Time (Optional)</span>
          <input
            type="datetime-local"
            value={draft.expiryAt}
            onChange={(e) => update("expiryAt", e.target.value)}
            className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
          <span className="block text-xs text-muted-foreground">
            Applicable for perishable items, packaged meals, or medicines.
          </span>
        </label>

        <label className="space-y-1.5 text-sm font-medium text-foreground sm:col-span-2">
          <span>Special Instructions / Access Notes</span>
          <textarea
            rows={3}
            value={draft.specialInstructions}
            onChange={(e) => update("specialInstructions", e.target.value)}
            placeholder="e.g. Ring flat 402, call before arriving, parking available near rear gate..."
            className="w-full rounded-md border border-border bg-background p-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </label>
      </div>
    </div>
  );
}
