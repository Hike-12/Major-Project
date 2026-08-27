"use client";

import React from "react";
import { IconCheck } from "@tabler/icons-react";
import type { GroupApplicationDraft } from "@/features/volunteers/types/group-application.types";

const SKILLS = [
  "Teaching",
  "Event Management",
  "Fundraising",
  "Social Media",
  "Photography",
  "Graphic Design",
  "Technology / IT",
  "Healthcare",
  "Public Speaking",
  "Administration",
  "Field Work",
  "Community Work",
  "Research",
  "Other",
];

const INTERESTS = [
  "Education",
  "Environment",
  "Healthcare",
  "Child Welfare",
  "Women Empowerment",
  "Animal Welfare",
  "Elderly Care",
  "Community Development",
  "Disaster Relief",
  "Fundraising",
  "Other",
];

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

export function StepBackground({
  draft,
  update,
  toggle,
}: {
  draft: GroupApplicationDraft;
  update: <K extends keyof GroupApplicationDraft>(
    key: K,
    value: GroupApplicationDraft[K],
  ) => void;
  toggle: (key: "skills" | "interests", item: string) => void;
}): React.JSX.Element {
  return (
    <div className="space-y-7">
      <div>
        <h2 className="font-heading text-xl font-bold text-foreground">
          Group Background &amp; Motivation
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Share what your group does and the skills you bring to the table.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Group Purpose / Mission"
          value={draft.purpose}
          onChange={(value) => update("purpose", value)}
          required
        />

        <Field
          label="Main Activities"
          value={draft.mainActivities}
          onChange={(value) => update("mainActivities", value)}
          required
        />

        <Field
          label="How long has your group existed?"
          value={draft.durationExisting}
          onChange={(value) => update("durationExisting", value)}
          required
        />
      </div>

      <div className="rounded-xl border border-border bg-muted/20 p-5">
        <h3 className="text-sm font-semibold text-foreground">
          Previous Volunteering Experience
        </h3>
        <div className="mt-3 flex gap-4 text-sm font-medium text-foreground">
          <label className="inline-flex items-center gap-2">
            <input
              type="radio"
              checked={draft.previousVolunteering}
              onChange={() => update("previousVolunteering", true)}
              className="text-primary focus:ring-primary"
            />
            Yes
          </label>
          <label className="inline-flex items-center gap-2">
            <input
              type="radio"
              checked={!draft.previousVolunteering}
              onChange={() => update("previousVolunteering", false)}
              className="text-primary focus:ring-primary"
            />
            No
          </label>
        </div>

        {draft.previousVolunteering ? (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field
              label="Organization Name"
              value={draft.previousOrganization}
              onChange={(value) => update("previousOrganization", value)}
            />
            <Field
              label="Activity Type"
              value={draft.previousActivityType}
              onChange={(value) => update("previousActivityType", value)}
            />
            <Field
              label="Duration"
              value={draft.previousDuration}
              onChange={(value) => update("previousDuration", value)}
            />
            <Field
              label="Description of Work"
              value={draft.previousDescription}
              onChange={(value) => update("previousDescription", value)}
            />
          </div>
        ) : null}
      </div>

      <div>
        <h3 className="mb-3 text-sm font-semibold text-foreground">Group Skills *</h3>
        <div className="flex flex-wrap gap-2">
          {SKILLS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => toggle("skills", item)}
              className={`rounded-md border px-3 py-2 text-xs font-medium transition ${
                draft.skills.includes(item)
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border bg-card text-muted-foreground hover:border-primary/50"
              }`}
            >
              {draft.skills.includes(item) ? (
                <IconCheck size={14} className="mr-1 inline" />
              ) : null}
              {item}
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="mb-3 text-sm font-semibold text-foreground">
          Group Causes &amp; Interests *
        </h3>
        <div className="flex flex-wrap gap-2">
          {INTERESTS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => toggle("interests", item)}
              className={`rounded-md border px-3 py-2 text-xs font-medium transition ${
                draft.interests.includes(item)
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border bg-card text-muted-foreground hover:border-primary/50"
              }`}
            >
              {draft.interests.includes(item) ? (
                <IconCheck size={14} className="mr-1 inline" />
              ) : null}
              {item}
            </button>
          ))}
        </div>
      </div>

      <label className="block space-y-1.5 text-sm font-medium text-foreground">
        <span>Why does your group want to volunteer together with this NGO? *</span>
        <textarea
          rows={4}
          value={draft.motivation}
          onChange={(e) => update("motivation", e.target.value)}
          placeholder="Share your group's motivation and goals for this collaboration..."
          className="w-full rounded-lg border border-input bg-background p-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20 resize-none"
        />
        <span className="block text-xs text-muted-foreground">
          Minimum 20 characters.
        </span>
      </label>
    </div>
  );
}
