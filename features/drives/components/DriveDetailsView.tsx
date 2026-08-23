"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  IconCalendar,
  IconClock,
  IconMapPin,
  IconUsers,
  IconArrowLeft,
} from "@tabler/icons-react";
import type { DriveDetail } from "../types";

export function DriveDetailsView(): React.JSX.Element {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [drive, setDrive] = useState<DriveDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/drives/${params.id}`)
      .then(async (response) => {
        if (!response.ok) throw new Error("Drive not found.");
        const payload = (await response.json()) as { data: DriveDetail };
        setDrive(payload.data);
      })
      .catch((error: unknown) =>
        setMessage(error instanceof Error ? error.message : "Drive could not be loaded."),
      )
      .finally(() => setLoading(false));
  }, [params.id]);
  const register = async (): Promise<void> => {
    setBusy(true);
    setMessage(null);
    const response = await fetch(`/api/drives/${params.id}/register`, {
      method:
        drive?.registration?.registration_status === "REGISTERED" ? "DELETE" : "POST",
    });
    const payload = (await response.json()) as {
      data?: { id?: string; status?: "REGISTERED" | "CANCELLED" };
      error?: { message?: string };
    };
    if (!response.ok)
      setMessage(payload.error?.message || "The registration could not be completed.");
    else {
      const cancelled = payload.data?.status === "CANCELLED";
      setMessage(
        cancelled ? "Registration cancelled." : "You are registered for this drive.",
      );
      router.refresh();
      setDrive((current) =>
        current
          ? {
              ...current,
              registered_count: Math.max(
                0,
                current.registered_count + (cancelled ? -1 : 1),
              ),
              registration: current.registration
                ? {
                    ...current.registration,
                    registration_status: payload.data?.status || "REGISTERED",
                  }
                : {
                    id: payload.data?.id || "",
                    drive_id: current.id,
                    volunteer_id: "",
                    registration_status: payload.data?.status || "REGISTERED",
                    attendance_status: "PENDING",
                    volunteer_hours: 0,
                    registered_at: new Date().toISOString(),
                    cancelled_at: null,
                  },
            }
          : current,
      );
    }
    setBusy(false);
  };
  if (loading) return <div className="h-80 animate-pulse rounded-lg bg-muted" />;
  if (!drive)
    return (
      <div
        role="alert"
        className="rounded-lg bg-destructive/10 p-5 text-sm text-destructive"
      >
        {message || "Drive not found."}
      </div>
    );
  const registered = drive.registration?.registration_status === "REGISTERED";
  return (
    <article className="mx-auto max-w-4xl space-y-6">
      <Link
        href="/drives"
        className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"
      >
        <IconArrowLeft size={16} />
        All drives
      </Link>
      <header className="border-b border-border pb-6">
        <span className="text-xs font-semibold uppercase tracking-widest text-primary">
          {drive.category.replaceAll("_", " ")}
        </span>
        <h1 className="mt-2 font-heading text-4xl font-bold">{drive.title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">Hosted by {drive.ngo_name}</p>
      </header>
      <div className="grid gap-4 sm:grid-cols-3">
        <Info
          icon={<IconCalendar size={18} />}
          label="Date"
          value={new Date(`${drive.event_date}T${drive.start_time}`).toLocaleDateString(
            [],
            { dateStyle: "long" },
          )}
        />
        <Info
          icon={<IconClock size={18} />}
          label="Time"
          value={`${drive.start_time.slice(0, 5)} - ${drive.end_time.slice(0, 5)}`}
        />
        <Info
          icon={<IconUsers size={18} />}
          label="Capacity"
          value={`${drive.registered_count} / ${drive.max_volunteers} registered`}
        />
      </div>
      <p className="text-base leading-7 text-muted-foreground">{drive.description}</p>
      <div className="grid gap-6 md:grid-cols-2">
        <section className="space-y-3 rounded-lg border border-border p-5">
          <h2 className="font-heading text-lg font-bold">Location</h2>
          <p className="flex items-start gap-2 text-sm text-muted-foreground">
            <IconMapPin size={18} className="mt-0.5 shrink-0 text-primary" />
            {drive.location_name}, {drive.address}
          </p>
          <a
            href={`https://www.openstreetmap.org/?mlat=${drive.latitude}&mlon=${drive.longitude}#map=16/${drive.latitude}/${drive.longitude}`}
            target="_blank"
            rel="noreferrer"
            className="text-sm font-semibold text-primary hover:underline"
          >
            Open map
          </a>
        </section>
        <section className="space-y-3 rounded-lg border border-border p-5">
          <h2 className="font-heading text-lg font-bold">Volunteer details</h2>
          <p className="text-sm text-muted-foreground">
            <strong>Skills:</strong>{" "}
            {drive.required_skills.length
              ? drive.required_skills.join(", ")
              : "No specific skills required"}
          </p>
          <p className="text-sm text-muted-foreground">
            <strong>Bring:</strong> {drive.volunteer_requirements || "Nothing specific"}
          </p>
          <p className="text-sm text-muted-foreground">
            <strong>Provided:</strong>{" "}
            {drive.equipment_provided || "Details provided by the NGO"}
          </p>
        </section>
      </div>
      {message ? (
        <p role="status" className="rounded-md bg-primary/10 p-3 text-sm">
          {message}
        </p>
      ) : null}
      <button
        type="button"
        disabled={busy || (!registered && drive.registered_count >= drive.max_volunteers)}
        onClick={() => void register()}
        className="inline-flex min-h-11 w-full items-center justify-center rounded-md bg-primary px-5 text-sm font-semibold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
      >
        {busy
          ? "Updating registration..."
          : registered
            ? "Cancel registration"
            : drive.registered_count >= drive.max_volunteers
              ? "Registration full"
              : "Register for drive"}
      </button>
    </article>
  );
}

function Info({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}): React.JSX.Element {
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <div className="flex items-center gap-2 text-primary">
        {icon}
        <span className="text-xs font-semibold uppercase tracking-wide">{label}</span>
      </div>
      <p className="mt-2 text-sm font-semibold text-foreground">{value}</p>
    </div>
  );
}
