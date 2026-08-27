"use client";

import React from "react";
import { IconCheck, IconPlus, IconTrash } from "@tabler/icons-react";
import { Select } from "@/components/ui/Select";
import type { SoloApplicationDraft } from "@/features/volunteers/types/solo-application.types";

const LANGUAGES = [
  "English",
  "Hindi",
  "Marathi",
  "Tamil",
  "Telugu",
  "Kannada",
  "Malayalam",
  "Bengali",
  "Gujarati",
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
  draft: SoloApplicationDraft;
  update: <K extends keyof SoloApplicationDraft>(
    key: K,
    value: SoloApplicationDraft[K],
  ) => void;
  toggle: (key: "languages", item: string) => void;
}): React.JSX.Element {
  return (
    <div className="space-y-7">
      <div>
        <h2 className="font-heading text-xl font-bold text-foreground">
          Tell us about your background
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Share the experience and context you would bring to this NGO.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-1.5 text-sm font-medium">
          <span>Highest Education Level *</span>
          <Select
            value={draft.educationLevel}
            onChange={(val) =>
              update("educationLevel", val as SoloApplicationDraft["educationLevel"])
            }
            options={[
              { value: "School", label: "School" },
              { value: "Diploma", label: "Diploma" },
              { value: "Undergraduate", label: "Undergraduate" },
              { value: "Postgraduate", label: "Postgraduate" },
              { value: "Other", label: "Other" },
            ]}
          />
        </label>
        <Field
          label="Field of Study / Specialization"
          value={draft.fieldOfStudy}
          onChange={(value) => update("fieldOfStudy", value)}
        />
        <Field
          label="Institution Name"
          value={draft.institutionName}
          onChange={(value) => update("institutionName", value)}
        />
        <Field
          label="Current Course / Program"
          value={draft.currentCourse}
          onChange={(value) => update("currentCourse", value)}
        />
        <Field
          label="Current Occupation"
          value={draft.occupation}
          onChange={(value) => update("occupation", value)}
          required
        />
        <Field
          label="Organization / Company"
          value={draft.organizationName}
          onChange={(value) => update("organizationName", value)}
        />
        <Field
          label="Years of Experience"
          value={draft.yearsOfExperience}
          onChange={(value) => update("yearsOfExperience", value)}
          type="number"
        />
      </div>

      <label className="flex items-center gap-2 text-sm font-medium text-foreground">
        <input
          type="checkbox"
          checked={draft.currentlyStudying}
          onChange={(event) => update("currentlyStudying", event.target.checked)}
          className="h-4 w-4 rounded border-border text-primary focus:ring-primary"
        />
        Currently studying
      </label>

      <div>
        <h3 className="mb-3 text-sm font-semibold text-foreground">Languages *</h3>
        <div className="flex flex-wrap gap-2">
          {LANGUAGES.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => toggle("languages", item)}
              className={`rounded-md border px-3 py-2 text-xs font-medium transition ${
                draft.languages.includes(item)
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border bg-card text-muted-foreground hover:border-primary/50"
              }`}
            >
              {draft.languages.includes(item) ? (
                <IconCheck size={14} className="mr-1 inline" />
              ) : null}
              {item}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-border bg-muted/20 p-5">
        <h3 className="text-sm font-semibold text-foreground">Previous volunteering</h3>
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
              value={draft.previousOrganizationName}
              onChange={(value) => update("previousOrganizationName", value)}
            />
            <Field
              label="Role"
              value={draft.previousRole}
              onChange={(value) => update("previousRole", value)}
            />
            <Field
              label="Duration"
              value={draft.previousDuration}
              onChange={(value) => update("previousDuration", value)}
            />
            <Field
              label="Main Responsibilities"
              value={draft.previousResponsibilities}
              onChange={(value) => update("previousResponsibilities", value)}
            />
          </div>
        ) : null}
      </div>

      <div>
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-foreground">
            Certifications / Training
          </h3>
          <button
            type="button"
            onClick={() =>
              update("certifications", [
                ...draft.certifications,
                { name: "", issuingOrganization: "", year: "" },
              ])
            }
            className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
          >
            <IconPlus size={15} /> Add Certification
          </button>
        </div>
        <div className="mt-3 space-y-3">
          {draft.certifications.map((cert, index) => (
            <div
              key={index}
              className="grid items-center gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-[1fr_1fr_120px_auto]"
            >
              <input
                placeholder="Certificate name"
                value={cert.name}
                onChange={(e) => {
                  const updated = [...draft.certifications];
                  updated[index] = { ...updated[index], name: e.target.value };
                  update("certifications", updated);
                }}
                className="h-10 rounded-lg border border-input bg-background px-3 text-xs outline-none focus:border-ring"
              />
              <input
                placeholder="Issuing organization"
                value={cert.issuingOrganization}
                onChange={(e) => {
                  const updated = [...draft.certifications];
                  updated[index] = {
                    ...updated[index],
                    issuingOrganization: e.target.value,
                  };
                  update("certifications", updated);
                }}
                className="h-10 rounded-lg border border-input bg-background px-3 text-xs outline-none focus:border-ring"
              />
              <input
                type="number"
                placeholder="Year"
                value={cert.year}
                onChange={(e) => {
                  const updated = [...draft.certifications];
                  updated[index] = { ...updated[index], year: e.target.value };
                  update("certifications", updated);
                }}
                className="h-10 rounded-lg border border-input bg-background px-3 text-xs outline-none focus:border-ring"
              />
              <button
                type="button"
                onClick={() =>
                  update(
                    "certifications",
                    draft.certifications.filter((_, i) => i !== index),
                  )
                }
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-destructive hover:bg-destructive/10"
                aria-label="Remove certification"
              >
                <IconTrash size={16} />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
