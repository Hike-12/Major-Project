"use client";

import React from "react";
import { IconMapPin, IconShieldCheck } from "@tabler/icons-react";
import type { PublicNgoItem } from "@/features/ngo/services/public-ngo.service";
import type { GroupApplicationDraft } from "@/features/volunteers/types/group-application.types";

export function StepReview({
  draft,
  ngo,
  update,
  onEdit,
  onSubmit,
  submitting,
}: {
  draft: GroupApplicationDraft;
  ngo: PublicNgoItem | undefined;
  update: <K extends keyof GroupApplicationDraft>(
    key: K,
    value: GroupApplicationDraft[K],
  ) => void;
  onEdit: (step: number) => void;
  onSubmit: () => Promise<void>;
  submitting: boolean;
}): React.JSX.Element {
  const sections = [
    [
      "Group",
      `${draft.groupName || "Not provided"} · ${draft.groupType} · ${draft.groupSize} members`,
    ],
    [
      "Coordinator",
      `${draft.coordinatorFullName || "Not provided"} · ${draft.coordinatorEmail || "Not provided"} · ${draft.coordinatorPhone || "Not provided"}`,
    ],
    [
      "Background",
      `${draft.purpose || "Purpose not provided"} · ${draft.mainActivities || "Activities not provided"}`,
    ],
    [
      "Skills & Interests",
      `${draft.skills.join(", ") || "No skills selected"} · ${draft.interests.join(", ") || "No interests selected"}`,
    ],
    [
      "Members",
      draft.members
        .map((member) => `${member.fullName || "Unnamed"} (${member.role})`)
        .join(", "),
    ],
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-heading text-xl font-bold text-foreground">
          Review &amp; submit
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Confirm your group application before sending it to the NGO.
        </p>
      </div>

      <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
        <p className="text-xs font-semibold uppercase text-primary">Selected NGO</p>
        <p className="mt-1 font-heading text-lg font-bold text-foreground">
          {ngo?.name || "No NGO selected"}
        </p>
        <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
          <IconMapPin size={15} />
          {ngo?.address || "Location not provided"}
        </p>
      </div>

      <div className="divide-y divide-border rounded-xl border border-border bg-card">
        {sections.map(([title, value], index) => (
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
        <p className="text-sm font-semibold text-foreground">
          Consent &amp; Authorization *
        </p>
        {(
          [
            [
              "confirmsAuthority",
              "I confirm that I am authorized to submit this application on behalf of the group.",
            ],
            ["confirmsAccuracy", "I confirm that the information provided is accurate."],
            ["agreesToGuidelines", "I agree to follow the NGO's volunteer guidelines."],
          ] as const
        ).map(([key, label]) => (
          <label
            key={key}
            className="flex items-start gap-2 text-sm text-muted-foreground"
          >
            <input
              type="checkbox"
              checked={draft[key]}
              onChange={(event) => update(key, event.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-border text-primary focus:ring-primary"
            />
            <span>{label}</span>
          </label>
        ))}
      </div>

      <button
        type="button"
        disabled={submitting}
        onClick={() => void onSubmit()}
        className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-60 shadow-sm transition hover:bg-primary/90"
      >
        <IconShieldCheck size={18} />
        <span>
          {submitting ? "Submitting group application..." : "Submit Group Application"}
        </span>
      </button>
    </div>
  );
}
