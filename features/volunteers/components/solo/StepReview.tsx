"use client";

import React from "react";
import { IconMapPin, IconShieldCheck } from "@tabler/icons-react";
import type { PublicNgoItem } from "@/features/ngo/services/public-ngo.service";
import type { SoloApplicationDraft } from "@/features/volunteers/types/solo-application.types";

export function StepReview({
  draft,
  ngo,
  update,
  onEdit,
  onSubmit,
  submitting,
}: {
  draft: SoloApplicationDraft;
  ngo: PublicNgoItem | undefined;
  update: <K extends keyof SoloApplicationDraft>(
    key: K,
    value: SoloApplicationDraft[K],
  ) => void;
  onEdit: (step: number) => void;
  onSubmit: () => Promise<void>;
  submitting: boolean;
}): React.JSX.Element {
  const summary = [
    [
      "Personal Information",
      `${draft.fullName || "Not provided"} · ${draft.email || "Not provided"} · ${draft.phone || "Not provided"}`,
    ],
    [
      "Background",
      `${draft.educationLevel}, ${draft.occupation || "occupation not provided"} · ${draft.languages.join(", ") || "languages not provided"}`,
    ],
    [
      "Skills & Interests",
      `${draft.skills.join(", ") || "No skills selected"} · ${draft.interests.join(", ") || "No interests selected"}`,
    ],
    [
      "Availability",
      `${draft.frequency} · ${draft.volunteeringMode} · ${draft.commitment} · ${draft.preferredDays.join(", ") || "No days selected"}`,
    ],
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-heading text-xl font-bold text-foreground">
          Review &amp; submit
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Check your information before sending this application to the NGO.
        </p>
      </div>

      <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-primary">
          Selected NGO
        </p>
        <p className="mt-1 font-heading text-lg font-bold text-foreground">
          {ngo?.name || "No NGO selected"}
        </p>
        <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
          <IconMapPin size={15} />
          {ngo?.address || "Location not provided"}
        </p>
      </div>

      <div className="divide-y divide-border rounded-xl border border-border bg-card">
        {summary.map(([title, value], index) => (
          <div key={title} className="flex items-start justify-between gap-4 p-4">
            <div>
              <h3 className="text-sm font-semibold text-foreground">{title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{value}</p>
            </div>
            <button
              type="button"
              onClick={() => onEdit(index + 1)}
              className="text-xs font-semibold text-primary hover:underline"
            >
              Edit
            </button>
          </div>
        ))}
      </div>

      <div className="space-y-3 rounded-xl border border-border bg-muted/20 p-4">
        <p className="text-sm font-semibold text-foreground">Consent *</p>
        <label className="flex items-start gap-2 text-sm text-muted-foreground">
          <input
            type="checkbox"
            checked={draft.confirmsAccuracy}
            onChange={(event) => update("confirmsAccuracy", event.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-border text-primary focus:ring-primary"
          />
          <span>I confirm that the information provided is accurate.</span>
        </label>
        <label className="flex items-start gap-2 text-sm text-muted-foreground">
          <input
            type="checkbox"
            checked={draft.agreesToGuidelines}
            onChange={(event) => update("agreesToGuidelines", event.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-border text-primary focus:ring-primary"
          />
          <span>I agree to follow the selected NGO&apos;s volunteer guidelines.</span>
        </label>
        <label className="flex items-start gap-2 text-sm text-muted-foreground">
          <input
            type="checkbox"
            checked={draft.understandsReview}
            onChange={(event) => update("understandsReview", event.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-border text-primary focus:ring-primary"
          />
          <span>I understand that my application will be reviewed by the NGO.</span>
        </label>
      </div>

      <button
        type="button"
        disabled={submitting}
        onClick={() => void onSubmit()}
        className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60 shadow-sm"
      >
        <IconShieldCheck size={18} />
        <span>{submitting ? "Submitting application..." : "Submit Application"}</span>
      </button>
    </div>
  );
}
