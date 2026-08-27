"use client";

import React from "react";
import { IconCheck } from "@tabler/icons-react";
import { Select } from "@/components/ui/Select";
import type { SoloApplicationDraft } from "@/features/volunteers/types/solo-application.types";

const DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

const TIMES = ["Morning", "Afternoon", "Evening", "Flexible"];

export function StepAvailability({
  draft,
  update,
  toggle,
}: {
  draft: SoloApplicationDraft;
  update: <K extends keyof SoloApplicationDraft>(
    key: K,
    value: SoloApplicationDraft[K],
  ) => void;
  toggle: (key: "preferredDays" | "preferredTimes", item: string) => void;
}): React.JSX.Element {
  return (
    <div className="space-y-7">
      <div>
        <h2 className="font-heading text-xl font-bold text-foreground">
          Availability and Commitment
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Let the organization know when and how you can participate.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-1.5 text-sm font-medium">
          <span>Frequency *</span>
          <Select
            value={draft.frequency}
            onChange={(val) =>
              update("frequency", val as SoloApplicationDraft["frequency"])
            }
            options={[
              { value: "Flexible", label: "Flexible" },
              { value: "Weekly", label: "Weekly" },
              { value: "Weekends", label: "Weekends" },
              { value: "Full-time", label: "Full-time" },
              { value: "Part-time", label: "Part-time" },
            ]}
          />
        </label>

        <label className="space-y-1.5 text-sm font-medium">
          <span>Volunteering Mode *</span>
          <Select
            value={draft.volunteeringMode}
            onChange={(val) =>
              update("volunteeringMode", val as SoloApplicationDraft["volunteeringMode"])
            }
            options={[
              { value: "On-site", label: "On-site" },
              { value: "Remote", label: "Remote" },
              { value: "Hybrid", label: "Hybrid" },
            ]}
          />
        </label>

        <label className="space-y-1.5 text-sm font-medium">
          <span>Commitment Type *</span>
          <Select
            value={draft.commitment}
            onChange={(val) =>
              update("commitment", val as SoloApplicationDraft["commitment"])
            }
            options={[
              { value: "Ongoing", label: "Ongoing" },
              { value: "Short-term", label: "Short-term" },
              { value: "Project-based", label: "Project-based" },
              { value: "One-time", label: "One-time" },
            ]}
          />
        </label>

        <div className="grid grid-cols-2 gap-2">
          <label className="space-y-1.5 text-sm font-medium">
            <span>Duration</span>
            <input
              type="number"
              min={1}
              value={draft.durationValue}
              onChange={(e) => update("durationValue", e.target.value)}
              className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
            />
          </label>
          <label className="space-y-1.5 text-sm font-medium">
            <span>Unit</span>
            <Select
              value={draft.durationUnit}
              onChange={(val) =>
                update("durationUnit", val as SoloApplicationDraft["durationUnit"])
              }
              options={[
                { value: "WEEKS", label: "Weeks" },
                { value: "MONTHS", label: "Months" },
                { value: "YEARS", label: "Years" },
              ]}
            />
          </label>
        </div>
      </div>

      <div>
        <h3 className="mb-3 text-sm font-semibold text-foreground">Preferred Days *</h3>
        <div className="flex flex-wrap gap-2">
          {DAYS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => toggle("preferredDays", item)}
              className={`rounded-md border px-3 py-2 text-xs font-medium transition ${
                draft.preferredDays.includes(item)
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border bg-card text-muted-foreground hover:border-primary/50"
              }`}
            >
              {draft.preferredDays.includes(item) ? (
                <IconCheck size={14} className="mr-1 inline" />
              ) : null}
              {item}
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="mb-3 text-sm font-semibold text-foreground">Preferred Times *</h3>
        <div className="flex flex-wrap gap-2">
          {TIMES.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => toggle("preferredTimes", item)}
              className={`rounded-md border px-3 py-2 text-xs font-medium transition ${
                draft.preferredTimes.includes(item)
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border bg-card text-muted-foreground hover:border-primary/50"
              }`}
            >
              {draft.preferredTimes.includes(item) ? (
                <IconCheck size={14} className="mr-1 inline" />
              ) : null}
              {item}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
