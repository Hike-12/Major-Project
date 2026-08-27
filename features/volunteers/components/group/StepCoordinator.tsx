"use client";

import React from "react";
import { Select } from "@/components/ui/Select";
import type { GroupApplicationDraft } from "@/features/volunteers/types/group-application.types";

const ROLES = [
  "Team Leader",
  "Teacher / Faculty",
  "HR / Corporate Coordinator",
  "Community Leader",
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

export function StepCoordinator({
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
        <h2 className="font-heading text-xl font-bold text-foreground">
          Lead Coordinator Contact
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          The primary contact responsible for organizing the group and liaising with the
          NGO.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Coordinator Full Name"
          value={draft.coordinatorFullName}
          onChange={(value) => update("coordinatorFullName", value)}
          required
        />

        <Field
          label="Coordinator Email"
          value={draft.coordinatorEmail}
          onChange={(value) => update("coordinatorEmail", value)}
          type="email"
          required
        />

        <Field
          label="Coordinator Phone"
          value={draft.coordinatorPhone}
          onChange={(value) => update("coordinatorPhone", value)}
          required
        />

        <label className="space-y-1.5 text-sm font-medium text-foreground">
          <span>Coordinator Role in Group *</span>
          <Select
            value={draft.coordinatorRole}
            onChange={(val) =>
              update("coordinatorRole", val as GroupApplicationDraft["coordinatorRole"])
            }
            options={ROLES.map((r) => ({ value: r, label: r }))}
          />
        </label>

        <label className="space-y-1.5 text-sm font-medium text-foreground sm:col-span-2">
          <span>Preferred Communication Method *</span>
          <Select
            value={draft.coordinatorCommunicationPreference}
            onChange={(val) =>
              update(
                "coordinatorCommunicationPreference",
                val as GroupApplicationDraft["coordinatorCommunicationPreference"],
              )
            }
            options={[
              { value: "Email", label: "Email" },
              { value: "Phone", label: "Phone" },
              { value: "SMS / WhatsApp", label: "SMS / WhatsApp" },
            ]}
          />
        </label>
      </div>
    </div>
  );
}
