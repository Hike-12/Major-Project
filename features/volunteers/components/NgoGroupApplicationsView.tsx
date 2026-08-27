"use client";

import React, { useState } from "react";
import {
  IconAlertCircle,
  IconCheck,
  IconClock,
  IconEye,
  IconRefresh,
  IconUsers,
  IconX,
} from "@tabler/icons-react";
import {
  useNgoGroupApplications,
  type NgoGroupApplication,
} from "@/features/volunteers/hooks/useNgoGroupApplications";

type Decision = "APPROVED" | "REJECTED" | "CHANGES_REQUESTED";

function stringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

export function NgoGroupApplicationsView(): React.JSX.Element {
  const { applications, isLoading, error, refetch, review } = useNgoGroupApplications();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest">("newest");

  if (isLoading)
    return (
      <div className="space-y-3" aria-busy="true">
        {[1, 2, 3].map((item) => (
          <div key={item} className="h-24 animate-pulse rounded-lg bg-muted" />
        ))}
      </div>
    );
  if (error)
    return (
      <div className="flex items-center justify-between rounded-lg bg-destructive/10 p-4 text-sm text-destructive">
        <span className="flex items-center gap-2">
          <IconAlertCircle size={18} />
          Unable to load group applications.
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
  if (!applications.length)
    return (
      <div className="rounded-lg border border-dashed border-border p-10 text-center">
        <IconUsers className="mx-auto text-muted-foreground" size={40} />
        <h2 className="mt-3 font-heading text-lg font-bold text-foreground">
          No group applications yet
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Group volunteer requests will appear here for review.
        </p>
      </div>
    );

  const decide = async (id: string, decision: Decision): Promise<void> => {
    await review.mutateAsync({ applicationId: id, decision, reviewNotes: notes });
    setNotes("");
    setExpandedId(null);
  };

  const query = search.trim().toLowerCase();
  const filtered = applications
    .filter((app) => {
      if (statusFilter !== "ALL" && app.status !== statusFilter) return false;
      if (query) {
        const matchGroup = app.group_name.toLowerCase().includes(query);
        const matchCoord = app.coordinator_full_name.toLowerCase().includes(query);
        const matchEmail = app.coordinator_email.toLowerCase().includes(query);
        const matchCity = app.city.toLowerCase().includes(query);
        const matchType = app.group_type.toLowerCase().includes(query);
        if (!matchGroup && !matchCoord && !matchEmail && !matchCity && !matchType) {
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

  const isFiltered = search.trim() !== "" || statusFilter !== "ALL";

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-heading text-xl font-bold text-foreground">
            Group applications
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Review the group, coordinator, and member details before approval.
          </p>
        </div>
        <span className="rounded-md bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground">
          {applications.filter((item) => item.status === "PENDING").length} pending
        </span>
      </div>

      {/* Filter Toolbar */}
      <div className="grid gap-3 rounded-lg border border-border bg-card p-4 sm:grid-cols-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by group, coordinator, city..."
          className="h-10 w-full rounded-md border border-border bg-background px-3 text-xs outline-none focus:border-primary"
        />
        <select
          value={statusFilter}
          aria-label="Filter group applications by status"
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-10 w-full rounded-md border border-border bg-background px-3 text-xs font-medium outline-none focus:border-primary"
        >
          <option value="ALL">All statuses</option>
          <option value="PENDING">Pending review</option>
          <option value="APPROVED">Approved</option>
          <option value="CHANGES_REQUESTED">Changes requested</option>
          <option value="REJECTED">Rejected</option>
        </select>
        <div className="flex gap-2">
          <select
            value={sortOrder}
            aria-label="Sort group applications by date"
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
          No group applications match your active filters.
        </div>
      ) : (
        filtered.map((application) => (
          <GroupApplicationCard
            key={application.id}
            application={application}
            expanded={expandedId === application.id}
            notes={expandedId === application.id ? notes : ""}
            onToggle={() =>
              setExpandedId(expandedId === application.id ? null : application.id)
            }
            onNotes={(value) => {
              setExpandedId(application.id);
              setNotes(value);
            }}
            onDecision={(decision) => void decide(application.id, decision)}
            busy={review.isPending && review.variables?.applicationId === application.id}
          />
        ))
      )}
    </div>
  );
}

function GroupApplicationCard({
  application,
  expanded,
  notes,
  onToggle,
  onNotes,
  onDecision,
  busy,
}: {
  application: NgoGroupApplication;
  expanded: boolean;
  notes: string;
  onToggle: () => void;
  onNotes: (value: string) => void;
  onDecision: (decision: Decision) => void;
  busy: boolean;
}): React.JSX.Element {
  const members = Array.isArray(application.members) ? application.members : [];
  const preferredDays = stringArray(application.preferred_days);
  const preferredTimes = stringArray(application.preferred_times);
  const applicationSkills = stringArray(application.skills);
  const applicationInterests = stringArray(application.interests);
  return (
    <article className="rounded-xl border border-border bg-card p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 className="flex items-center gap-2 font-heading text-base font-bold text-foreground">
            <IconUsers size={18} className="text-primary" />
            {application.group_name}
          </h3>
          <p className="mt-1 text-xs text-muted-foreground">
            {application.group_type} · {application.group_size} members · coordinator:{" "}
            {application.coordinator_full_name}
          </p>
        </div>
        <span className="inline-flex w-fit items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
          {application.status === "PENDING" ? (
            <IconClock size={14} />
          ) : application.status === "APPROVED" ? (
            <IconCheck size={14} />
          ) : (
            <IconAlertCircle size={14} />
          )}
          {application.status}
        </span>
      </div>
      {expanded ? (
        <div className="mt-4 grid gap-4 border-t border-border pt-4 text-sm sm:grid-cols-2">
          <div>
            <p className="font-semibold">Description</p>
            <p className="mt-1 text-muted-foreground">{application.description}</p>
            <p className="mt-3 font-semibold">Purpose and activities</p>
            <p className="mt-1 text-muted-foreground">
              {application.purpose} · {application.main_activities}
            </p>
          </div>
          <div>
            <p className="font-semibold">Coordinator</p>
            <p className="mt-1 text-muted-foreground">
              {application.coordinator_full_name} · {application.coordinator_email} ·{" "}
              {application.coordinator_phone}
            </p>
            <p className="mt-1 text-muted-foreground">
              {application.coordinator_role} ·{" "}
              {application.coordinator_communication_preference}
            </p>
            <p className="mt-3 font-semibold">Availability</p>
            <p className="mt-1 text-muted-foreground">
              {preferredDays.join(", ")} · {preferredTimes.join(", ")} ·{" "}
              {application.volunteering_mode} · {application.commitment}
            </p>
          </div>
          <div>
            <p className="font-semibold">Skills and interests</p>
            <p className="mt-1 text-muted-foreground">{applicationSkills.join(", ")}</p>
            <p className="mt-1 text-muted-foreground">
              {applicationInterests.join(", ")}
            </p>
            <p className="mt-3 font-semibold">Motivation</p>
            <p className="mt-1 text-muted-foreground">{application.motivation}</p>
          </div>
          <div>
            <p className="font-semibold">Members ({members.length})</p>
            <div className="mt-1 space-y-1 text-muted-foreground">
              {members.map((member, index) => (
                <p key={index}>
                  {typeof member === "object" && member !== null && "fullName" in member
                    ? String(member.fullName)
                    : "Member"}{" "}
                  ·{" "}
                  {typeof member === "object" && member !== null && "role" in member
                    ? String(member.role)
                    : "MEMBER"}
                </p>
              ))}
            </div>
          </div>
        </div>
      ) : null}
      <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-border pt-4">
        <button
          type="button"
          onClick={onToggle}
          className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
        >
          <IconEye size={15} />
          {expanded ? "Hide details" : "View full application"}
        </button>
        {application.status === "PENDING" ||
        application.status === "CHANGES_REQUESTED" ? (
          <>
            <textarea
              value={notes}
              onChange={(event) => onNotes(event.target.value)}
              rows={1}
              placeholder="Optional review note"
              className="min-w-52 flex-1 rounded-lg border border-input bg-background px-3 py-2 text-xs outline-none focus:border-ring"
            />
            <button
              type="button"
              disabled={busy}
              onClick={() => onDecision("APPROVED")}
              className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-60"
            >
              <IconCheck size={15} /> Approve
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => onDecision("CHANGES_REQUESTED")}
              className="rounded-md bg-amber-500 px-3 py-2 text-xs font-semibold text-white disabled:opacity-60"
            >
              Request changes
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => onDecision("REJECTED")}
              className="inline-flex items-center gap-1 rounded-md bg-destructive px-3 py-2 text-xs font-semibold text-white disabled:opacity-60"
            >
              <IconX size={15} /> Reject
            </button>
          </>
        ) : null}
      </div>
    </article>
  );
}
