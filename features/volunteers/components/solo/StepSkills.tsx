"use client";

import React from "react";
import { IconCheck } from "@tabler/icons-react";
import type { SoloApplicationDraft } from "@/features/volunteers/types/solo-application.types";

const SKILLS = [
  "Teaching",
  "Event Management",
  "Fundraising",
  "Social Media",
  "Photography",
  "Graphic Design",
  "Content Writing",
  "Technology / IT",
  "Healthcare",
  "Public Speaking",
  "Administration",
  "Field Work",
  "Community Work",
  "Research",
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
];

export function StepSkills({
  draft,
  update,
  toggle,
}: {
  draft: SoloApplicationDraft;
  update: <K extends keyof SoloApplicationDraft>(
    key: K,
    value: SoloApplicationDraft[K],
  ) => void;
  toggle: (key: "skills" | "interests", item: string) => void;
}): React.JSX.Element {
  return (
    <div className="space-y-7">
      <div>
        <h2 className="font-heading text-xl font-bold text-foreground">
          Skills and Causes
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Tell us how you would like to help and what causes you care about most.
        </p>
      </div>

      <div>
        <h3 className="mb-3 text-sm font-semibold text-foreground">Skills *</h3>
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
          Causes and Interests *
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
        <span>Why do you want to volunteer with this NGO? *</span>
        <textarea
          rows={4}
          value={draft.motivation}
          onChange={(e) => update("motivation", e.target.value)}
          placeholder="Share your motivation, goals, and what you hope to achieve through this volunteering experience..."
          className="w-full rounded-lg border border-input bg-background p-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20 resize-none"
        />
        <span className="block text-xs text-muted-foreground">
          Minimum 20 characters.
        </span>
      </label>
    </div>
  );
}
