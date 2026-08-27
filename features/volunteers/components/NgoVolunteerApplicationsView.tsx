"use client";

import React, { useState } from "react";
import {
  IconAlertCircle,
  IconCheck,
  IconClipboardCheck,
  IconClock,
  IconMail,
  IconMapPin,
  IconPhone,
  IconRefresh,
  IconUser,
  IconX,
} from "@tabler/icons-react";
import {
  useNgoVolunteerApplications,
  type NgoApplicationStatus,
  type NgoVolunteerApplication,
} from "@/features/volunteers/hooks/useNgoVolunteerApplications";

const statusLabel: Record<NgoApplicationStatus, string> = {
  PENDING: "Pending review",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  CHANGES_REQUESTED: "Changes requested",
};

function ApplicationSkeleton(): React.JSX.Element {
  return (
    <div
      className="space-y-3"
      aria-busy="true"
      aria-label="Loading volunteer applications"
    >
      {[1, 2, 3].map((item) => (
        <div key={item} className="h-24 animate-pulse rounded-lg bg-muted" />
      ))}
    </div>
  );
}

function Detail({
  application,
}: {
  application: NgoVolunteerApplication;
}): React.JSX.Element {
  return (
    <div className="mt-4 grid gap-4 border-t border-border pt-4 text-sm sm:grid-cols-2">
      <div>
        <p className="font-semibold text-foreground">Contact</p>
        <p className="mt-1 flex items-center gap-2 text-muted-foreground">
          <IconMail size={15} />
          {application.email}
        </p>
        <p className="mt-1 flex items-center gap-2 text-muted-foreground">
          <IconPhone size={15} />
          {application.phone}
        </p>
        <p className="mt-1 flex items-center gap-2 text-muted-foreground">
          <IconMapPin size={15} />
          {application.city}, {application.state_region}, {application.country}
        </p>
      </div>
      <div>
        <p className="font-semibold text-foreground">Background</p>
        <p className="mt-1 text-muted-foreground">
          {application.education_level}
          {application.field_of_study ? ` · ${application.field_of_study}` : ""}
        </p>
        <p className="mt-1 text-muted-foreground">
          {application.occupation}
          {application.organization_name ? ` · ${application.organization_name}` : ""}
        </p>
        <p className="mt-1 text-muted-foreground">
          Languages: {application.languages.join(", ")}
        </p>
      </div>
      <div>
        <p className="font-semibold text-foreground">Skills and interests</p>
        <p className="mt-1 text-muted-foreground">{application.skills.join(", ")}</p>
        <p className="mt-1 text-muted-foreground">
          Causes: {application.interests.join(", ")}
        </p>
      </div>
      <div>
        <p className="font-semibold text-foreground">Availability</p>
        <p className="mt-1 text-muted-foreground">
          {application.frequency} · {application.volunteering_mode} ·{" "}
          {application.commitment}
        </p>
        <p className="mt-1 text-muted-foreground">
          {application.preferred_days.join(", ")} ·{" "}
          {application.preferred_times.join(", ")}
        </p>
      </div>
      <div className="sm:col-span-2">
        <p className="font-semibold text-foreground">Motivation</p>
        <p className="mt-1 leading-relaxed text-muted-foreground">
          {application.motivation}
        </p>
      </div>
      {application.previous_volunteering ? (
        <div className="sm:col-span-2">
          <p className="font-semibold text-foreground">Previous volunteering</p>
          <p className="mt-1 text-muted-foreground">
            {application.previous_organization_name || "Organization not provided"} ·{" "}
            {application.previous_role || "Role not provided"}
          </p>
          <p className="mt-1 text-muted-foreground">
            {application.previous_responsibilities || "Responsibilities not provided"}
          </p>
        </div>
      ) : null}
    </div>
  );
}

export function NgoVolunteerApplicationsView(): React.JSX.Element {
  const { applications, isLoading, error, refetch, review } =
    useNgoVolunteerApplications();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [modeFilter, setModeFilter] = useState<string>("ALL");
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest">("newest");

  if (isLoading) return <ApplicationSkeleton />;
  if (error)
    return (
      <div className="flex items-center justify-between rounded-lg border border-destructive/20 bg-destructive/10 p-4 text-sm text-destructive">
        <span className="flex items-center gap-2">
          <IconAlertCircle size={18} />
          {error instanceof Error ? error.message : "Unable to load applications."}
        </span>
        <button
          type="button"
          onClick={() => refetch()}
          className="inline-flex items-center gap-1 font-semibold underline"
        >
          <IconRefresh size={15} /> Retry
        </button>
      </div>
    );
  if (applications.length === 0)
    return (
      <div className="rounded-lg border border-dashed border-border p-10 text-center">
        <IconClipboardCheck className="mx-auto text-muted-foreground" size={40} />
        <h2 className="mt-3 font-heading text-lg font-bold text-foreground">
          No volunteer applications yet
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          New solo volunteer applications will appear here for review.
        </p>
      </div>
    );

  const decide = async (
    applicationId: string,
    decision: Exclude<NgoApplicationStatus, "PENDING">,
  ): Promise<void> => {
    await review.mutateAsync({ applicationId, decision, reviewNotes: notes });
    setNotes("");
    setExpandedId(null);
  };

  const query = search.trim().toLowerCase();
  const filtered = applications
    .filter((app) => {
      if (statusFilter !== "ALL" && app.status !== statusFilter) return false;
      if (modeFilter !== "ALL" && app.volunteering_mode !== modeFilter) return false;
      if (query) {
        const matchName = app.full_name.toLowerCase().includes(query);
        const matchEmail = app.email.toLowerCase().includes(query);
        const matchPhone = app.phone.toLowerCase().includes(query);
        const matchCity = app.city.toLowerCase().includes(query);
        const matchOcc = app.occupation.toLowerCase().includes(query);
        const matchSkills = app.skills.some((s) => s.toLowerCase().includes(query));
        if (
          !matchName &&
          !matchEmail &&
          !matchPhone &&
          !matchCity &&
          !matchOcc &&
          !matchSkills
        ) {
          return false;
        }
      }
      return true;
    })
    .sort((a, b) => {
      const dateA = new Date(a.created_at).getTime();
      const dateB = new Date(b.created_at).getTime();
      return sortOrder === "newest" ? dateB - dateA : dateA - dateB;
    });

  const isFiltered =
    search.trim() !== "" || statusFilter !== "ALL" || modeFilter !== "ALL";

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-heading text-xl font-bold text-foreground">
            Volunteer applications
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Review applicant details before creating an active volunteer relationship.
          </p>
        </div>
        <span className="rounded-md bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground">
          {applications.filter((item) => item.status === "PENDING").length} pending
        </span>
      </div>

      {/* Filter Toolbar */}
      <div className="grid gap-3 rounded-lg border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-4">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name, skill, city..."
          className="h-10 w-full rounded-md border border-border bg-background px-3 text-xs outline-none focus:border-primary"
        />
        <select
          value={statusFilter}
          aria-label="Filter applications by status"
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-10 w-full rounded-md border border-border bg-background px-3 text-xs font-medium outline-none focus:border-primary"
        >
          <option value="ALL">All statuses</option>
          <option value="PENDING">Pending review</option>
          <option value="APPROVED">Approved</option>
          <option value="CHANGES_REQUESTED">Changes requested</option>
          <option value="REJECTED">Rejected</option>
        </select>
        <select
          value={modeFilter}
          aria-label="Filter applications by volunteering mode"
          onChange={(e) => setModeFilter(e.target.value)}
          className="h-10 w-full rounded-md border border-border bg-background px-3 text-xs font-medium outline-none focus:border-primary"
        >
          <option value="ALL">All modes</option>
          <option value="On-site">On-site</option>
          <option value="Remote">Remote</option>
          <option value="Hybrid">Hybrid</option>
        </select>
        <div className="flex gap-2">
          <select
            value={sortOrder}
            aria-label="Sort applications by date"
            onChange={(e) => setSortOrder(e.target.value as "newest" | "oldest")}
            className="h-10 flex-1 rounded-md border border-border bg-background px-3 text-xs font-medium outline-none focus:border-primary"
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </select>
          {isFiltered ? (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setStatusFilter("ALL");
                setModeFilter("ALL");
              }}
              className="h-10 rounded-md border border-border px-3 text-xs font-semibold hover:bg-muted"
            >
              Reset
            </button>
          ) : null}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
          No volunteer applications match your active filters.
        </div>
      ) : (
        filtered.map((application) => {
          const expanded = expandedId === application.id;
          const busy =
            review.isPending && review.variables?.applicationId === application.id;
          return (
            <article
              key={application.id}
              className="rounded-xl border border-border bg-card p-5"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h3 className="flex items-center gap-2 font-heading text-base font-bold text-foreground">
                    <IconUser size={18} className="text-primary" />
                    {application.full_name}
                  </h3>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Applied {new Date(application.created_at).toLocaleDateString()} ·{" "}
                    {application.occupation} · {application.volunteering_mode}
                  </p>
                </div>
                <span
                  className={`inline-flex w-fit items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold ${application.status === "APPROVED" ? "bg-emerald-50 text-emerald-700" : application.status === "REJECTED" ? "bg-rose-50 text-rose-700" : application.status === "CHANGES_REQUESTED" ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-700"}`}
                >
                  {application.status === "PENDING" ? (
                    <IconClock size={14} />
                  ) : application.status === "APPROVED" ? (
                    <IconCheck size={14} />
                  ) : (
                    <IconAlertCircle size={14} />
                  )}
                  {statusLabel[application.status]}
                </span>
              </div>
              {expanded ? <Detail application={application} /> : null}
              <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-border pt-4">
                <button
                  type="button"
                  onClick={() => setExpandedId(expanded ? null : application.id)}
                  className="text-sm font-semibold text-primary hover:underline"
                >
                  {expanded ? "Hide details" : "View full application"}
                </button>
                {application.status === "PENDING" ||
                application.status === "CHANGES_REQUESTED" ? (
                  <>
                    <textarea
                      value={expanded ? notes : ""}
                      onChange={(event) => {
                        setExpandedId(application.id);
                        setNotes(event.target.value);
                      }}
                      placeholder="Optional review note"
                      rows={1}
                      className="min-w-52 flex-1 rounded-lg border border-input bg-background px-3 py-2 text-xs outline-none focus:border-ring"
                    />
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void decide(application.id, "APPROVED")}
                      className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-60"
                    >
                      <IconCheck size={15} /> Approve
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void decide(application.id, "CHANGES_REQUESTED")}
                      className="inline-flex items-center gap-1 rounded-md bg-amber-500 px-3 py-2 text-xs font-semibold text-white disabled:opacity-60"
                    >
                      Request changes
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void decide(application.id, "REJECTED")}
                      className="inline-flex items-center gap-1 rounded-md bg-destructive px-3 py-2 text-xs font-semibold text-white disabled:opacity-60"
                    >
                      <IconX size={15} /> Reject
                    </button>
                  </>
                ) : null}
              </div>
            </article>
          );
        })
      )}
    </div>
  );
}
