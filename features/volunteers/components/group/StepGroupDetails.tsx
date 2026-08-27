"use client";

import React from "react";
import { Select } from "@/components/ui/Select";
import type { GroupApplicationDraft } from "@/features/volunteers/types/group-application.types";

const TYPES = [
  "College / Student Group",
  "Corporate / Employee Group",
  "Community Group",
  "Friends / Family",
  "School Group",
  "Organization / Institution",
  "Other",
] as const;

function Field({
  label,
  value,
  onChange,
  type = "text",
  required = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  required?: boolean;
}): React.JSX.Element {
  return (
    <label className="block space-y-1.5 text-sm font-medium text-foreground">
      <span>
        {label}
        {required ? " *" : ""}
      </span>
      <input
        type={type}
        required={required}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
      />
    </label>
  );
}

export function StepGroupDetails({
  draft,
  update,
}: {
  draft: GroupApplicationDraft;
  update: <K extends keyof GroupApplicationDraft>(
    key: K,
    value: GroupApplicationDraft[K],
  ) => void;
}): React.JSX.Element {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-heading text-xl font-bold text-foreground">Group Details</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Tell us about your team, club, or organization.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Group Name"
          value={draft.groupName}
          onChange={(value) => update("groupName", value)}
          required
        />

        <label className="space-y-1.5 text-sm font-medium text-foreground">
          <span>Group Type *</span>
          <Select
            value={draft.groupType}
            onChange={(val) =>
              update("groupType", val as GroupApplicationDraft["groupType"])
            }
            options={TYPES.map((t) => ({ value: t, label: t }))}
          />
        </label>

        <Field
          label="Group Size (Members)"
          value={draft.groupSize}
          onChange={(value) => update("groupSize", value)}
          type="number"
          required
        />

        <Field
          label="City / Base Location"
          value={draft.city}
          onChange={(value) => update("city", value)}
          required
        />
      </div>

      <label className="block space-y-1.5 text-sm font-medium text-foreground">
        <span>Group Description *</span>
        <textarea
          rows={4}
          value={draft.description}
          onChange={(e) => update("description", e.target.value)}
          placeholder="Describe your group, members, mission, and background..."
          className="w-full rounded-lg border border-input bg-background p-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20 resize-none"
        />
        <span className="block text-xs text-muted-foreground">
          Minimum 20 characters.
        </span>
      </label>
    </div>
  );
}
