"use client";

import React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { IconCalendar, IconMapPin, IconClock } from "@tabler/icons-react";
import type { DriveRow, DriveRegistrationRow } from "../types";

type Item = DriveRegistrationRow & { drive?: DriveRow & { ngo_name: string } };

export function MyDrivesView(): React.JSX.Element {
  const query = useQuery({
    queryKey: ["my-drives"],
    queryFn: async (): Promise<Item[]> => {
      const response = await fetch("/api/volunteer/drives");
      if (!response.ok) throw new Error("Your drives could not be loaded.");
      const payload = (await response.json()) as { data?: Item[] };
      return payload.data || [];
    },
  });
  if (query.isLoading)
    return (
      <div className="grid gap-4 md:grid-cols-2">
        <div className="h-40 animate-pulse rounded-xl bg-muted" />
        <div className="h-40 animate-pulse rounded-xl bg-muted" />
      </div>
    );
  if (query.isError)
    return (
      <div
        role="alert"
        className="rounded-xl bg-destructive/10 p-4 text-sm text-destructive"
      >
        Your drives could not be loaded.{" "}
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
  const active = items.filter(
    (item) =>
      item.registration_status === "REGISTERED" && item.drive?.status !== "COMPLETED",
  );
  const completed = items.filter((item) => item.drive?.status === "COMPLETED");
  return (
    <section className="space-y-8">
      <header className="flex items-end justify-between border-b border-border pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">
            Your participation
          </p>
          <h1 className="mt-2 font-heading text-3xl font-bold text-foreground">
            My drives
          </h1>
        </div>
        <Link
          href="/drives"
          className="text-sm font-semibold text-primary hover:underline"
        >
          Find a drive
        </Link>
      </header>
      <DriveGroup title="Upcoming" items={active} />
      <DriveGroup title="Completed" items={completed} />
    </section>
  );
}

function DriveGroup({
  title,
  items,
}: {
  title: string;
  items: Item[];
}): React.JSX.Element {
  return (
    <section className="space-y-3">
      <h2 className="font-heading text-xl font-bold text-foreground">{title}</h2>
      {items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border p-8 text-sm text-muted-foreground">
          No {title.toLowerCase()} drives yet.
        </p>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {items.map((item) =>
            item.drive ? (
              <Link
                key={item.id}
                href={`/drives/${item.drive.id}`}
                className="rounded-xl border border-border bg-card p-4 hover:border-primary/50 transition-colors shadow-xs"
              >
                <h3 className="font-heading text-lg font-bold text-foreground">
                  {item.drive.title}
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {item.drive.ngo_name}
                </p>
                <div className="mt-3 grid gap-2 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-2">
                    <IconCalendar size={14} />
                    {item.drive.event_date}
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <IconClock size={14} />
                    {item.drive.start_time.slice(0, 5)} -{" "}
                    {item.drive.end_time.slice(0, 5)}
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <IconMapPin size={14} />
                    {item.drive.location_name}
                  </span>
                </div>
                <p className="mt-3 text-xs font-semibold text-primary">
                  {item.attendance_status === "PRESENT"
                    ? `${item.volunteer_hours} volunteer hours`
                    : item.registration_status}
                </p>
              </Link>
            ) : null,
          )}
        </div>
      )}
    </section>
  );
}
