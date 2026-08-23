"use client";

import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { IconPlus, IconCalendar, IconUsers } from "@tabler/icons-react";
import { DriveCreateForm } from "./DriveCreateForm";
import { DriveRosterView } from "./DriveRosterView";
import type { DriveSummary } from "../types";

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
  if (query.isLoading) return <div className="h-48 animate-pulse rounded-lg bg-muted" />;
  if (query.isError)
    return (
      <div
        role="alert"
        className="rounded-lg bg-destructive/10 p-4 text-sm text-destructive"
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
          <h2 className="font-heading text-2xl font-bold">Drives</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Create public activities and manage participation.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => void query.refetch()}
            className="min-h-10 rounded-md border border-border px-3 text-xs font-semibold hover:bg-muted"
          >
            Refresh
          </button>
          <button
            type="button"
            onClick={() => setCreating((value) => !value)}
            className="inline-flex min-h-10 items-center gap-2 rounded-md bg-primary px-3 text-sm font-semibold text-primary-foreground"
          >
            <IconPlus size={17} />
            {creating ? "Close form" : "Create new drive"}
          </button>
        </div>
      </header>
      {creating ? (
        <div className="rounded-lg border border-border bg-background p-5">
          <DriveCreateForm
            onCreated={() => {
              setCreating(false);
              void query.refetch();
            }}
          />
        </div>
      ) : null}
      {items.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
          No drives yet. Create your first community activity.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((drive) => (
            <article key={drive.id} className="rounded-lg border border-border p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-heading text-lg font-bold">{drive.title}</h3>
                  <p className="mt-1 text-xs uppercase tracking-wide text-primary">
                    {drive.category.replaceAll("_", " ")}
                  </p>
                </div>
                <span className="rounded-sm bg-muted px-2 py-1 text-xs font-semibold">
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
                  {drive.registered_count} / {drive.max_volunteers} registered
                </p>
                <p>{drive.location_name}</p>
              </div>
              <select
                aria-label={`Update status for ${drive.title}`}
                value={drive.status}
                onChange={(event) => void updateStatus(drive.id, event.target.value)}
                className="mt-4 h-10 w-full rounded-md border border-border bg-background px-3 text-sm"
              >
                {statuses.map((status) => (
                  <option key={status} value={status}>
                    {status.replaceAll("_", " ")}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() =>
                  setSelectedDrive(selectedDrive?.id === drive.id ? null : drive)
                }
                className="mt-3 w-full rounded-md border border-border px-3 py-2 text-xs font-semibold hover:bg-muted"
              >
                {selectedDrive?.id === drive.id
                  ? "Hide roster"
                  : "View registered volunteers"}
              </button>
              {selectedDrive?.id === drive.id ? (
                <div className="mt-4">
                  <DriveRosterView drive={drive} />
                </div>
              ) : null}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
