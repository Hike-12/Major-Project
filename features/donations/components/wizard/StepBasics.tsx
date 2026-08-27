"use client";

import React from "react";
import { Select } from "@/components/ui/Select";
import { donationTypes } from "../../schemas";
import {
  DONATION_TYPE_LABELS,
  type DonationDraft,
  type DonationType,
} from "../../types/donation-wizard.types";

interface StepBasicsProps {
  draft: DonationDraft;
  update: <K extends keyof DonationDraft>(key: K, value: DonationDraft[K]) => void;
}

export function StepBasics({ draft, update }: StepBasicsProps): React.JSX.Element {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="font-heading text-lg font-bold text-foreground">
          Step 1: Donation Basics
        </h3>
        <p className="mt-1 text-xs text-muted-foreground">
          Select what kind of items you are contributing and specify the quantity.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-1.5 text-sm font-medium text-foreground">
          <span>Donation Category *</span>
          <Select
            value={draft.donationType}
            onChange={(val) => update("donationType", val as DonationType)}
            options={donationTypes.map((type) => ({
              value: type,
              label: DONATION_TYPE_LABELS[type] || type,
            }))}
          />
        </label>

        <label className="space-y-1.5 text-sm font-medium text-foreground">
          <span>Donor Type *</span>
          <Select
            value={draft.donorType}
            onChange={(val) => update("donorType", val)}
            options={[
              { value: "Individual", label: "Individual Citizen" },
              { value: "Restaurant", label: "Restaurant / Bakery" },
              { value: "Corporate", label: "Corporate / Business" },
              { value: "Community Group", label: "Community Group / Society" },
              { value: "Other", label: "Other" },
            ]}
          />
        </label>

        <label className="space-y-1.5 text-sm font-medium text-foreground sm:col-span-2">
          <span>Donation Title *</span>
          <input
            type="text"
            required
            value={draft.title}
            onChange={(e) => update("title", e.target.value)}
            placeholder="e.g. 50 Packaged Meals or Winter Sweaters & Jackets"
            className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </label>

        <label className="space-y-1.5 text-sm font-medium text-foreground sm:col-span-2">
          <span>Description</span>
          <textarea
            rows={3}
            value={draft.description}
            onChange={(e) => update("description", e.target.value)}
            placeholder="Describe the items, condition, packaging, or any helpful context..."
            className="w-full rounded-md border border-border bg-background p-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </label>

        <label className="space-y-1.5 text-sm font-medium text-foreground">
          <span>Quantity *</span>
          <input
            type="number"
            min="0.01"
            step="0.01"
            required
            value={draft.quantity}
            onChange={(e) => update("quantity", e.target.value)}
            placeholder="e.g. 50"
            className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </label>

        <label className="space-y-1.5 text-sm font-medium text-foreground">
          <span>Unit of Measurement *</span>
          <input
            type="text"
            required
            value={draft.unit}
            onChange={(e) => update("unit", e.target.value)}
            placeholder="e.g. packets, kg, boxes, pieces"
            className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </label>
      </div>
    </div>
  );
}
