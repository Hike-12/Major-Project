"use client";

import React, { useState } from "react";
import {
  IconClipboardList,
  IconMapPin,
  IconCalendarEvent,
  IconClock,
  IconCheck,
  IconLoader,
  IconAlertCircle,
  IconTruck,
  IconRefresh,
} from "@tabler/icons-react";
import { useMemberAssignments } from "../hooks/useMemberAssignments";
import type { AssignmentStatus, MemberAssignmentDetail } from "../types/assignment.types";

const STATUS_BADGE: Record<AssignmentStatus, { label: string; className: string }> = {
  ASSIGNED: {
    label: "Assigned",
    className:
      "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400",
  },
  IN_PROGRESS: {
    label: "In Progress",
    className:
      "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-400",
  },
  COMPLETED: {
    label: "Completed",
    className:
      "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400",
  },
  CANCELLED: {
    label: "Cancelled",
    className: "bg-muted text-muted-foreground border-border",
  },
};

export function MemberAssignmentsView(): React.JSX.Element {
  const { assignments, isLoading, isError, error, refetch, updateStatus, isUpdating } =
    useMemberAssignments();
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const handleStatusChange = async (
    assignmentId: string,
    nextStatus: AssignmentStatus,
  ) => {
    try {
      setUpdatingId(assignmentId);
      await updateStatus({ assignmentId, status: nextStatus });
    } finally {
      setUpdatingId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="rounded-xl border border-border bg-card p-6 shadow-2xs space-y-3">
        <div className="h-5 w-44 rounded bg-muted animate-pulse mb-3" />
        <div className="h-16 rounded-lg bg-muted animate-pulse" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="rounded-xl border border-destructive/20 bg-destructive/10 p-4 text-xs text-destructive flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <IconAlertCircle size={16} className="shrink-0" />
          <span>
            {error instanceof Error ? error.message : "Could not load assignments."}
          </span>
        </div>
        <button onClick={() => void refetch()} className="font-semibold underline">
          Retry
        </button>
      </div>
    );
  }

  const activeAssignments = assignments.filter(
    (a) => a.status === "ASSIGNED" || a.status === "IN_PROGRESS",
  );
  const pastAssignments = assignments.filter(
    (a) => a.status === "COMPLETED" || a.status === "CANCELLED",
  );

  if (assignments.length === 0) {
    return (
      <div className="rounded-xl border border-border bg-card p-6 shadow-2xs">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-heading text-base font-bold text-foreground flex items-center gap-2">
            <IconClipboardList size={20} className="text-primary" />
            My Active Assignments
          </h3>
          <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold text-muted-foreground">
            0 active
          </span>
        </div>
        <div className="rounded-lg border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
          <p className="font-medium text-foreground">No current assignments</p>
          <p className="mt-1">
            When an NGO Admin assigns you to collect a donation or participate in a drive,
            it will appear here.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-border bg-card p-6 shadow-2xs space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border/60 pb-4">
        <div>
          <h3 className="font-heading text-base font-bold text-foreground flex items-center gap-2">
            <IconClipboardList size={20} className="text-primary" />
            My Task &amp; Collection Assignments
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            {activeAssignments.length} active assignment
            {activeAssignments.length === 1 ? "" : "s"} · {pastAssignments.length}{" "}
            completed
          </p>
        </div>
        <button
          type="button"
          onClick={() => void refetch()}
          className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground"
        >
          <IconRefresh size={14} />
          Refresh
        </button>
      </div>

      {/* Active Assignments */}
      {activeAssignments.length > 0 && (
        <div className="space-y-3">
          <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Current Action Items ({activeAssignments.length})
          </p>
          <div className="space-y-3">
            {activeAssignments.map((asgn: MemberAssignmentDetail) => {
              const badge = STATUS_BADGE[asgn.status];
              const isDonation = asgn.assignment_type === "DONATION_COLLECTION";
              const isBusy = isUpdating && updatingId === asgn.id;

              return (
                <div
                  key={asgn.id}
                  className="rounded-xl border border-primary/20 bg-primary/5 p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-heading text-sm font-bold text-foreground">
                          {isDonation
                            ? `Collection: ${asgn.donation?.title || "Donation Package"}`
                            : `Drive: ${asgn.drive?.title || "NGO Event"}`}
                        </span>
                        <span
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {isDonation
                          ? `${asgn.donation?.quantity} ${asgn.donation?.unit} · ${asgn.donation?.address}`
                          : `${asgn.drive?.category.replace(/_/g, " ")} · ${asgn.drive?.location_name}`}
                      </p>
                    </div>

                    {/* Status Action Buttons */}
                    <div className="flex items-center gap-2">
                      {asgn.status === "ASSIGNED" && (
                        <button
                          type="button"
                          onClick={() => handleStatusChange(asgn.id, "IN_PROGRESS")}
                          disabled={isBusy}
                          className="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                        >
                          {isBusy ? (
                            <IconLoader size={12} className="animate-spin" />
                          ) : (
                            <IconTruck size={12} />
                          )}
                          Start {isDonation ? "Collection" : "Task"}
                        </button>
                      )}

                      {asgn.status === "IN_PROGRESS" && (
                        <button
                          type="button"
                          onClick={() => handleStatusChange(asgn.id, "COMPLETED")}
                          disabled={isBusy}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                        >
                          {isBusy ? (
                            <IconLoader size={12} className="animate-spin" />
                          ) : (
                            <IconCheck size={12} />
                          )}
                          Mark {isDonation ? "Collected" : "Completed"}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Metadata */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-muted-foreground border-t border-border/40 pt-2">
                    {asgn.scheduled_date && (
                      <span className="flex items-center gap-1.5">
                        <IconCalendarEvent size={13} className="text-primary" />
                        Date: {new Date(asgn.scheduled_date).toLocaleDateString()}
                      </span>
                    )}
                    {asgn.scheduled_start_time && (
                      <span className="flex items-center gap-1.5">
                        <IconClock size={13} className="text-primary" />
                        Time: {asgn.scheduled_start_time} –{" "}
                        {asgn.scheduled_end_time || ""}
                      </span>
                    )}
                    {asgn.donation?.address && (
                      <span className="flex items-center gap-1.5 sm:col-span-2">
                        <IconMapPin size={13} className="text-primary" />
                        Pickup Location: {asgn.donation.address}
                      </span>
                    )}
                  </div>

                  {asgn.notes && (
                    <p className="text-xs text-muted-foreground italic bg-card/60 p-2 rounded border border-border/40">
                      &ldquo;{asgn.notes}&rdquo;
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Past / Completed Assignments */}
      {pastAssignments.length > 0 && (
        <div className="space-y-2 pt-2 border-t border-border/60">
          <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Past Completed Tasks ({pastAssignments.length})
          </p>
          <div className="space-y-2">
            {pastAssignments.slice(0, 3).map((asgn) => {
              const badge = STATUS_BADGE[asgn.status];
              return (
                <div
                  key={asgn.id}
                  className="flex items-center justify-between rounded-lg border border-border p-3 text-xs text-muted-foreground"
                >
                  <div className="space-y-0.5">
                    <p className="font-semibold text-foreground">
                      {asgn.assignment_type === "DONATION_COLLECTION"
                        ? asgn.donation?.title || "Donation Collection"
                        : asgn.drive?.title || "Relief Drive"}
                    </p>
                    <p className="text-[11px]">
                      {asgn.completed_at
                        ? `Completed on ${new Date(asgn.completed_at).toLocaleDateString()}`
                        : "Completed"}
                    </p>
                  </div>
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${badge.className}`}
                  >
                    {badge.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
