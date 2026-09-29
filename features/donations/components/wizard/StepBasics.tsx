"use client";

import React, { useState } from "react";
import {
  IconSparkles,
  IconLoader2,
  IconWand,
  IconAlertCircle,
  IconCheck,
} from "@tabler/icons-react";
import { Select } from "@/components/ui/Select";
import { useAiExtract } from "@/features/ai/hooks/useAiExtract";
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
  const [smartText, setSmartText] = useState("");
  const [showSmartFill, setShowSmartFill] = useState(false);
  const [smartSuccess, setSmartSuccess] = useState(false);
  const [smartError, setSmartError] = useState<string | null>(null);

  const { mutate: extractDetails, isPending: isExtracting } = useAiExtract();

  const handleExtract = () => {
    if (!smartText.trim() || isExtracting) return;
    setSmartError(null);
    setSmartSuccess(false);

    extractDetails(
      { rawText: smartText.trim() },
      {
        onSuccess: (data) => {
          const ext = data.extraction;
          if (ext.suggestedTitle) update("title", ext.suggestedTitle);
          if (ext.suggestedCategory)
            update("donationType", ext.suggestedCategory as DonationType);
          if (ext.extractedQuantity !== null && ext.extractedQuantity !== undefined) {
            update("quantity", String(ext.extractedQuantity));
          }
          if (ext.extractedUnit) update("unit", ext.extractedUnit);
          if (ext.specialInstructions)
            update("specialInstructions", ext.specialInstructions);
          if (!draft.description && smartText.trim()) {
            update("description", smartText.trim());
          }
          setSmartSuccess(true);
          setTimeout(() => setSmartSuccess(false), 4000);
        },
        onError: (err) => {
          setSmartError(err.message || "Could not extract donation attributes.");
        },
      },
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="font-heading text-lg font-bold text-foreground">
            Step 1: Donation Basics
          </h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Select what kind of items you are contributing and specify the quantity.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowSmartFill(!showSmartFill)}
          className="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-lg border border-primary/30 bg-primary/5 px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary/10 transition-colors shadow-2xs"
        >
          <IconSparkles size={14} />
          <span>{showSmartFill ? "Hide Smart-Fill" : "AI Smart-Fill"}</span>
        </button>
      </div>

      {/* AI Smart Fill Card */}
      {showSmartFill && (
        <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 space-y-3 shadow-2xs">
          <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
            <IconWand size={15} className="text-primary" />
            <span>Smart Auto-Fill from Plain Text</span>
          </div>
          <p className="text-[11px] text-muted-foreground">
            Paste an item description, batch message, or food menu and AI will
            automatically parse the category, quantity, and title.
          </p>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={smartText}
              onChange={(e) => setSmartText(e.target.value)}
              placeholder="e.g. 50 packets of freshly prepared rice meals from lunch event"
              disabled={isExtracting}
              className="flex-1 rounded-md border border-border bg-card px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground/60 outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 disabled:opacity-50"
            />
            <button
              type="button"
              onClick={handleExtract}
              disabled={!smartText.trim() || isExtracting}
              className="inline-flex items-center justify-center gap-1.5 rounded-md bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50"
            >
              {isExtracting ? (
                <IconLoader2 size={14} className="animate-spin" />
              ) : (
                <IconSparkles size={14} />
              )}
              <span>{isExtracting ? "Parsing..." : "Auto-Fill"}</span>
            </button>
          </div>

          {smartSuccess && (
            <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1">
              <IconCheck size={13} />
              Fields populated successfully from your description!
            </p>
          )}

          {smartError && (
            <p className="text-[11px] text-destructive flex items-center gap-1">
              <IconAlertCircle size={13} />
              {smartError}
            </p>
          )}
        </div>
      )}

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
