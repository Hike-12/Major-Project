"use client";

import React from "react";
import { IconCheck, IconPlus, IconTrash } from "@tabler/icons-react";
import { Select } from "@/components/ui/Select";
import type {
  GroupApplicationDraft,
  GroupMemberDraft,
} from "@/features/volunteers/types/group-application.types";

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

export function StepMembers({
  draft,
  update,
  toggle,
}: {
  draft: GroupApplicationDraft;
  update: <K extends keyof GroupApplicationDraft>(
    key: K,
    value: GroupApplicationDraft[K],
  ) => void;
  toggle: (key: "preferredDays" | "preferredTimes", item: string) => void;
}): React.JSX.Element {
  const addMember = () => {
    const newMember: GroupMemberDraft = {
      fullName: "",
      emailOrPhone: "",
      ageGroup: "",
      role: "MEMBER",
    };
    update("members", [...draft.members, newMember]);
  };

  const removeMember = (index: number) => {
    update(
      "members",
      draft.members.filter((_, i) => i !== index),
    );
  };

  const updateMember = (index: number, field: keyof GroupMemberDraft, value: string) => {
    const updated = draft.members.map((m, i) =>
      i === index ? { ...m, [field]: value } : m,
    );
    update("members", updated);
  };

  return (
    <div className="space-y-7">
      <div>
        <h2 className="font-heading text-xl font-bold text-foreground">
          Group Members &amp; Availability
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          List the members in your group and set your collective availability.
        </p>
      </div>

      {/* Member Roster */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-foreground">
            Group Member Roster ({draft.members.length} / {draft.groupSize || "?"})
          </h3>
          <button
            type="button"
            onClick={addMember}
            className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
          >
            <IconPlus size={15} /> Add Member
          </button>
        </div>

        <div className="space-y-3">
          {draft.members.map((member, index) => (
            <div
              key={index}
              className="grid items-center gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-[1.5fr_1.5fr_1fr_1fr_auto]"
            >
              <input
                placeholder="Full Name *"
                value={member.fullName}
                onChange={(e) => updateMember(index, "fullName", e.target.value)}
                className="h-10 rounded-lg border border-input bg-background px-3 text-xs outline-none focus:border-ring"
              />
              <input
                placeholder="Email or Phone *"
                value={member.emailOrPhone}
                onChange={(e) => updateMember(index, "emailOrPhone", e.target.value)}
                className="h-10 rounded-lg border border-input bg-background px-3 text-xs outline-none focus:border-ring"
              />
              <input
                placeholder="Age Group (e.g. 18–25)"
                value={member.ageGroup}
                onChange={(e) => updateMember(index, "ageGroup", e.target.value)}
                className="h-10 rounded-lg border border-input bg-background px-3 text-xs outline-none focus:border-ring"
              />
              <Select
                value={member.role}
                onChange={(val) =>
                  updateMember(index, "role", val as GroupMemberDraft["role"])
                }
                options={[
                  { value: "COORDINATOR", label: "Coordinator" },
                  { value: "MEMBER", label: "Member" },
                ]}
              />
              {draft.members.length > 2 ? (
                <button
                  type="button"
                  onClick={() => removeMember(index)}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-destructive hover:bg-destructive/10"
                  aria-label="Remove member"
                >
                  <IconTrash size={16} />
                </button>
              ) : (
                <div className="w-10" />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Availability Settings */}
      <div className="grid gap-4 border-t border-border pt-6 sm:grid-cols-2">
        <label className="space-y-1.5 text-sm font-medium">
          <span>Volunteering Mode *</span>
          <Select
            value={draft.volunteeringMode}
            onChange={(val) =>
              update("volunteeringMode", val as GroupApplicationDraft["volunteeringMode"])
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
              update("commitment", val as GroupApplicationDraft["commitment"])
            }
            options={[
              { value: "Ongoing", label: "Ongoing" },
              { value: "Short-term", label: "Short-term" },
              { value: "Project-based", label: "Project-based" },
              { value: "One-time", label: "One-time" },
            ]}
          />
        </label>

        <div className="grid grid-cols-2 gap-2 sm:col-span-2">
          <label className="space-y-1.5 text-sm font-medium">
            <span>Volunteer Duration</span>
            <input
              type="number"
              min={1}
              value={draft.durationValue}
              onChange={(e) => update("durationValue", e.target.value)}
              className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
            />
          </label>
          <label className="space-y-1.5 text-sm font-medium">
            <span>Duration Unit</span>
            <Select
              value={draft.durationUnit}
              onChange={(val) =>
                update("durationUnit", val as GroupApplicationDraft["durationUnit"])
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
