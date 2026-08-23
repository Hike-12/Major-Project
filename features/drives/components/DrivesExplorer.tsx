"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  IconCalendar,
  IconMapPin,
  IconUsers,
  IconCurrentLocation,
} from "@tabler/icons-react";
import type { DriveSummary } from "../types";

const categoryLabels: Record<string, string> = {
  BEACH_CLEANUP: "Beach Cleanup",
  TREE_PLANTATION: "Tree Plantation",
  FOOD_DISTRIBUTION: "Food Distribution",
  BLOOD_DONATION: "Blood Donation",
  COMMUNITY_CLEANUP: "Community Cleanup",
  EDUCATION: "Education",
  MEDICAL: "Medical",
  DISASTER_RELIEF: "Disaster Relief",
  DONATION_DISTRIBUTION: "Donation Distribution",
  OTHER: "Other",
};

function dateRange(period: string): { from?: string; to?: string } {
  if (!period) return {};
  const now = new Date();
  const from = new Date(now);
  const to = new Date(now);
  if (period === "week") to.setDate(now.getDate() + 7);
  if (period === "month") to.setMonth(now.getMonth() + 1);
  return { from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10) };
}

export function DrivesExplorer(): React.JSX.Element {
  const [drives, setDrives] = useState<DriveSummary[]>([]);
  const [category, setCategory] = useState("");
  const [period, setPeriod] = useState("");
  const [location, setLocation] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [sort, setSort] = useState("upcoming");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        ...(category ? { category } : {}),
        ...dateRange(period),
        ...(location
          ? { latitude: String(location.latitude), longitude: String(location.longitude) }
          : {}),
      });
      const response = await fetch(`/api/drives?${params}`);
      if (!response.ok) throw new Error("Drives could not be loaded.");
      const payload = (await response.json()) as { data?: DriveSummary[] };
      setDrives(payload.data || []);
    } catch (loadError) {
      setError(
        loadError instanceof Error ? loadError.message : "Drives could not be loaded.",
      );
    } finally {
      setLoading(false);
    }
  }, [category, period, location]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);
  const visible = [...drives].sort((a, b) =>
    sort === "nearest"
      ? (a.distance_km ?? Infinity) - (b.distance_km ?? Infinity)
      : sort === "needed"
        ? b.max_volunteers - b.registered_count - (a.max_volunteers - a.registered_count)
        : `${a.event_date}${a.start_time}`.localeCompare(
            `${b.event_date}${b.start_time}`,
          ),
  );
  const useLocation = (): void =>
    navigator.geolocation.getCurrentPosition(
      (position) =>
        setLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        }),
      () => setError("Location access was unavailable."),
    );

  return (
    <section className="space-y-6">
      <header className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">
            Community action
          </p>
          <h1 className="mt-2 font-heading text-3xl font-bold">Find a drive</h1>
          <p className="mt-2 max-w-xl text-sm text-muted-foreground">
            Show up for a local cause. Register as a participant without joining another
            NGO.
          </p>
        </div>
        <Link
          href="/volunteer/drives"
          className="text-sm font-semibold text-primary hover:underline"
        >
          My drives
        </Link>
      </header>
      <div className="grid gap-3 rounded-lg border border-border bg-card p-4 sm:grid-cols-4">
        <select
          aria-label="Filter by category"
          value={category}
          onChange={(event) => setCategory(event.target.value)}
          className="h-10 rounded-md border border-border bg-background px-3 text-sm"
        >
          <option value="">All categories</option>
          {Object.entries(categoryLabels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by date"
          value={period}
          onChange={(event) => setPeriod(event.target.value)}
          className="h-10 rounded-md border border-border bg-background px-3 text-sm"
        >
          <option value="">All upcoming</option>
          <option value="week">This week</option>
          <option value="month">This month</option>
        </select>
        <select
          aria-label="Sort drives"
          value={sort}
          onChange={(event) => setSort(event.target.value)}
          className="h-10 rounded-md border border-border bg-background px-3 text-sm"
        >
          <option value="upcoming">Upcoming first</option>
          <option value="nearest">Nearest first</option>
          <option value="needed">Most needed</option>
        </select>
        <button
          type="button"
          onClick={useLocation}
          className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md border border-border px-3 text-sm font-semibold hover:bg-muted"
        >
          <IconCurrentLocation size={16} />
          {location ? "Location enabled" : "Use my location"}
        </button>
      </div>
      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="h-48 animate-pulse rounded-lg bg-muted" />
          <div className="h-48 animate-pulse rounded-lg bg-muted" />
        </div>
      ) : error ? (
        <div
          role="alert"
          className="rounded-lg border border-destructive/20 bg-destructive/10 p-4 text-sm text-destructive"
        >
          {error}{" "}
          <button
            type="button"
            onClick={() => void load()}
            className="ml-2 font-semibold underline"
          >
            Retry
          </button>
        </div>
      ) : visible.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border p-12 text-center text-sm text-muted-foreground">
          No published drives match these filters.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {visible.map((drive) => (
            <article
              key={drive.id}
              className="flex flex-col rounded-lg border border-border bg-card p-5 shadow-xs"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wide text-primary">
                    {categoryLabels[drive.category]}
                  </span>
                  <h2 className="mt-2 font-heading text-xl font-bold">{drive.title}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">{drive.ngo_name}</p>
                </div>
                <span className="rounded-sm bg-primary/10 px-2 py-1 text-xs font-semibold text-primary">
                  {drive.max_volunteers - drive.registered_count} spots
                </span>
              </div>
              <div className="mt-5 grid gap-2 text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-2">
                  <IconCalendar size={16} />
                  {new Date(`${drive.event_date}T${drive.start_time}`).toLocaleString(
                    [],
                    { dateStyle: "medium", timeStyle: "short" },
                  )}
                </span>
                <span className="inline-flex items-center gap-2">
                  <IconMapPin size={16} />
                  {drive.location_name}
                  {drive.distance_km !== null
                    ? ` · ${drive.distance_km.toFixed(1)} km away`
                    : ""}
                </span>
                <span className="inline-flex items-center gap-2">
                  <IconUsers size={16} />
                  {drive.registered_count} / {drive.max_volunteers} registered
                </span>
              </div>
              <Link
                href={`/drives/${drive.id}`}
                className="mt-5 inline-flex min-h-10 items-center justify-center rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground"
              >
                View details
              </Link>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
