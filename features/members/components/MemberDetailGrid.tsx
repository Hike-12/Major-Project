import React from "react";

export function formatValue(value: unknown): string {
  if (value === null || value === undefined || value === "") return "Not provided";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (Array.isArray(value)) {
    if (value.length === 0) return "Not provided";
    return value
      .map((item) =>
        typeof item === "object" && item !== null ? JSON.stringify(item) : String(item),
      )
      .join(", ");
  }
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

export type DetailSection = {
  title: string;
  fields: Array<[string, unknown]>;
};

export function MemberDetailGrid({
  sections,
}: {
  sections: DetailSection[];
}): React.JSX.Element {
  return (
    <div className="border-t border-border bg-muted/20 p-4">
      <div className="grid gap-4 xl:grid-cols-2">
        {sections.map((section) => (
          <section
            key={section.title}
            className="rounded-xl border border-border bg-card p-4 shadow-xs"
          >
            <h5 className="font-heading text-base font-semibold text-foreground">
              {section.title}
            </h5>
            <dl className="mt-3 divide-y divide-border">
              {section.fields.map(([label, value]) => (
                <div
                  key={label}
                  className="grid gap-1 py-2.5 text-sm sm:grid-cols-[180px_1fr]"
                >
                  <dt className="font-medium text-muted-foreground">{label}</dt>
                  <dd className="min-w-0 break-words text-foreground">
                    {formatValue(value)}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </div>
  );
}

export function volunteerSections(details: Record<string, unknown>): DetailSection[] {
  return [
    {
      title: "Personal",
      fields: [
        ["Full name", details.full_name],
        ["Email", details.email],
        ["Phone", details.phone],
        ["City", details.city],
        ["State / Region", details.state_region],
        ["Country", details.country],
        ["Date of birth", details.date_of_birth],
        ["Gender", details.gender],
        ["Profile photo path", details.profile_photo_path],
      ],
    },
    {
      title: "Background",
      fields: [
        ["Education level", details.education_level],
        ["Field of study", details.field_of_study],
        ["Institution", details.institution_name],
        ["Currently studying", details.currently_studying],
        ["Current course", details.current_course],
        ["Occupation", details.occupation],
        ["Organization", details.organization_name],
        ["Years of experience", details.years_of_experience],
        ["Languages", details.languages],
        ["Certifications", details.certifications],
      ],
    },
    {
      title: "Volunteering",
      fields: [
        ["Previous volunteering", details.previous_volunteering],
        ["Previous organization", details.previous_organization_name],
        ["Previous role", details.previous_role],
        ["Previous duration", details.previous_duration],
        ["Previous responsibilities", details.previous_responsibilities],
        ["Skills", details.skills],
        ["Interests", details.interests],
        ["Motivation", details.motivation],
        ["Frequency", details.frequency],
        ["Preferred days", details.preferred_days],
        ["Preferred times", details.preferred_times],
        ["Mode", details.volunteering_mode],
        ["Commitment", details.commitment],
        [
          "Duration",
          `${formatValue(details.duration_value)} ${formatValue(details.duration_unit)}`,
        ],
      ],
    },
    {
      title: "Review",
      fields: [
        ["Application status", details.status],
        ["Applied on", details.created_at],
        ["Reviewed at", details.reviewed_at],
        ["Review notes", details.review_notes],
      ],
    },
  ];
}

export function groupSections(details: Record<string, unknown>): DetailSection[] {
  return [
    {
      title: "Group",
      fields: [
        ["Group name", details.group_name],
        ["Group type", details.group_type],
        ["Group size", details.group_size],
        ["City", details.city],
        ["Description", details.description],
        ["Logo path", details.group_logo_path],
      ],
    },
    {
      title: "Coordinator",
      fields: [
        ["Full name", details.coordinator_full_name],
        ["Email", details.coordinator_email],
        ["Phone", details.coordinator_phone],
        ["Role", details.coordinator_role],
        ["Communication preference", details.coordinator_communication_preference],
      ],
    },
    {
      title: "Background",
      fields: [
        ["Purpose", details.purpose],
        ["Main activities", details.main_activities],
        ["Existing duration", details.duration_existing],
        ["Previous volunteering", details.previous_volunteering],
        ["Previous organization", details.previous_organization],
        ["Previous activity type", details.previous_activity_type],
        ["Previous duration", details.previous_duration],
        ["Previous description", details.previous_description],
        ["Skills", details.skills],
        ["Interests", details.interests],
        ["Motivation", details.motivation],
      ],
    },
    {
      title: "Availability",
      fields: [
        ["Preferred days", details.preferred_days],
        ["Preferred times", details.preferred_times],
        ["Mode", details.volunteering_mode],
        ["Commitment", details.commitment],
        [
          "Duration",
          `${formatValue(details.duration_value)} ${formatValue(details.duration_unit)}`,
        ],
      ],
    },
    {
      title: "Review",
      fields: [
        ["Application status", details.status],
        ["Applied on", details.created_at],
        ["Reviewed at", details.reviewed_at],
        ["Review notes", details.review_notes],
      ],
    },
  ];
}
