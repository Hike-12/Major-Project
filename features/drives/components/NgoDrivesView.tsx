"use client";

import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  IconPlus,
  IconCalendar,
  IconUsers,
  IconX,
  IconSparkles,
} from "@tabler/icons-react";
import { DriveCreateForm } from "./DriveCreateForm";
import { DriveRosterView } from "./DriveRosterView";
import type { DriveSummary } from "../types";
import { Select } from "@/components/ui/Select";
import { DriveVolunteerRecommendationModal } from "@/features/assignments";

const statuses = [
  "DRAFT",
  "PUBLISHED",
  "REGISTRATION_CLOSED",
  "ONGOING",
  "COMPLETED",
  "CANCELLED",
] as const;

export function NgoDrivesView(): React.JSX.Element {
  const [creating, setCreating] = useState(false);
  const [selectedDrive, setSelectedDrive] = useState<DriveSummary | null>(null);
  const [recommendationDriveId, setRecommendationDriveId] = useState<string | null>(null);
  const query = useQuery({
    queryKey: ["ngo-drives"],
    refetchInterval: 10_000,
    queryFn: async (): Promise<DriveSummary[]> => {
      const response = await fetch("/api/ngo/drives");
      if (!response.ok) throw new Error("Drives could not be loaded.");
      const payload = (await response.json()) as { data?: DriveSummary[] };
      return payload.data || [];
    },
  });
  const updateStatus = async (id: string, status: string): Promise<void> => {
    const response = await fetch(`/api/ngo/drives/${id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (response.ok) void query.refetch();
  };
  if (query.isLoading) return <div className="h-48 animate-pulse rounded-xl bg-muted" />;
  if (query.isError)
    return (
      <div
        role="alert"
        className="rounded-xl bg-destructive/10 p-4 text-sm text-destructive"
      >
        {query.error.message}{" "}
        <button
          type="button"
          onClick={() => void query.refetch()}
          className="font-semibold underline"
        >
          Retry
        </button>
      </div>
    );
  const items = query.data || [];
  return (
    <section className="space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <h2 className="font-heading text-2xl font-bold text-foreground">Drives</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Create public activities and manage participation.
          </p>
        </div>
        <div className="flex gap-2">
          {!creating && (
            <button
              type="button"
              onClick={() => setCreating(true)}
              className="inline-flex min-h-10 items-center gap-2 rounded-md bg-primary px-3 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-colors shadow-sm"
            >
              <IconPlus size={17} />
              Create new drive
            </button>
          )}
        </div>
      </header>
      {creating ? (
        <div className="mt-6 border-b border-border pb-8">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-heading text-lg font-bold text-foreground">New Drive</h3>
            <button
              type="button"
              onClick={() => setCreating(false)}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              <IconX size={16} />
              Close form
            </button>
          </div>
          <DriveCreateForm
            onCreated={() => {
              setCreating(false);
              void query.refetch();
            }}
          />
        </div>
      ) : null}
      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
          No drives yet. Create your first community activity.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((drive) => {
            const isEligibleForRecs =
              drive.status === "PUBLISHED" || drive.status === "ONGOING";
            return (
              <article
                key={drive.id}
                className="rounded-xl border border-border bg-card p-5 shadow-xs flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-heading text-lg font-bold text-foreground">
                        {drive.title}
                      </h3>
                      <p className="mt-1 text-xs uppercase tracking-wide text-primary">
                        {drive.category.replaceAll("_", " ")}
                      </p>
                    </div>
                    <span className="rounded-md bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground">
                      {drive.status}
                    </span>
                  </div>
                  <div className="mt-4 space-y-2 text-sm text-muted-foreground">
                    <p className="flex items-center gap-2">
                      <IconCalendar size={15} />
                      {drive.event_date} · {drive.start_time.slice(0, 5)}
                    </p>
                    <p className="flex items-center gap-2">
                      <IconUsers size={15} />
                      {drive.registered_count} registered / {drive.max_volunteers} max
                      capacity
                    </p>
                    <p>{drive.location_name}</p>
                  </div>
                  <Select
                    value={drive.status}
                    onChange={(val) => void updateStatus(drive.id, val)}
                    className="mt-4"
                    options={statuses.map((status) => ({
                      value: status,
                      label: status.replaceAll("_", " "),
                    }))}
                  />
                </div>

                <div className="mt-4 space-y-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {isEligibleForRecs && (
                      <button
                        type="button"
                        onClick={() => setRecommendationDriveId(drive.id)}
                        className="flex items-center justify-center gap-1.5 rounded-md border border-primary/30 bg-primary/5 px-3 py-2 text-xs font-semibold text-primary hover:bg-primary/10 transition-colors shadow-2xs"
                      >
                        <IconSparkles size={14} />
                        AI Recommend
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedDrive(selectedDrive?.id === drive.id ? null : drive)
                      }
                      className={`flex items-center justify-center gap-1.5 rounded-md border border-border px-3 py-2 text-xs font-semibold hover:bg-muted transition-colors ${
                        !isEligibleForRecs ? "sm:col-span-2" : ""
                      }`}
                    >
                      {selectedDrive?.id === drive.id ? (
                        <>
                          <IconX size={15} />
                          <span>Close roster</span>
                        </>
                      ) : (
                        "View roster"
                      )}
                    </button>
                  </div>

                  {selectedDrive?.id === drive.id ? (
                    <div className="mt-3 border-t border-border pt-3">
                      <DriveRosterView drive={drive} />
                    </div>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <DriveVolunteerRecommendationModal
        driveId={recommendationDriveId}
        isOpen={recommendationDriveId !== null}
        onClose={() => setRecommendationDriveId(null)}
        onAssigned={() => void query.refetch()}
      />
    </section>
  );
}
