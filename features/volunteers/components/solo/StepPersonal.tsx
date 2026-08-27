"use client";

import React from "react";
import type { SoloApplicationDraft } from "@/features/volunteers/types/solo-application.types";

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

export function StepPersonal({
  draft,
  update,
}: {
  draft: SoloApplicationDraft;
  update: <K extends keyof SoloApplicationDraft>(
    key: K,
    value: SoloApplicationDraft[K],
  ) => void;
}): React.JSX.Element {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-heading text-xl font-bold text-foreground">
          Tell us about yourself
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          These details help the NGO contact and understand you.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Full Name"
          value={draft.fullName}
          onChange={(value) => update("fullName", value)}
          required
        />
        <Field
          label="Email"
          value={draft.email}
          onChange={(value) => update("email", value)}
          type="email"
          required
        />
        <Field
          label="Phone Number"
          value={draft.phone}
          onChange={(value) => update("phone", value)}
          required
        />
        <Field
          label="City"
          value={draft.city}
          onChange={(value) => update("city", value)}
          required
        />
        <Field
          label="State / Region"
          value={draft.stateRegion}
          onChange={(value) => update("stateRegion", value)}
          required
        />
        <Field
          label="Country"
          value={draft.country}
          onChange={(value) => update("country", value)}
          required
        />
        <Field
          label="Date of Birth"
          value={draft.dateOfBirth}
          onChange={(value) => update("dateOfBirth", value)}
          type="date"
        />
        <Field
          label="Gender"
          value={draft.gender}
          onChange={(value) => update("gender", value)}
        />
      </div>
      <p className="text-xs text-muted-foreground">
        Profile photo upload will be connected when the secure volunteer media bucket is
        added.
      </p>
    </div>
  );
}
