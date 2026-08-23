"use client";

import React, { useCallback, useEffect, useState } from "react";
import { IconClipboardCheck } from "@tabler/icons-react";
import type { DriveSummary } from "../types";

type Registration = {
  id: string;
  volunteer_id: string;
  volunteer_name: string;
  attendance_status: "PENDING" | "PRESENT" | "ABSENT";
  volunteer_hours: number;
};

export function DriveRosterView({ drive }: { drive: DriveSummary }): React.JSX.Element {
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    const response = await fetch(`/api/ngo/drives/${drive.id}/registrations`);
    const payload = (await response.json()) as { data?: Registration[] };
    setRegistrations(payload.data || []);
    setLoading(false);
  }, [drive.id]);
  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);
  const update = async (
    registration: Registration,
    status: Registration["attendance_status"],
    hours: number,
  ): Promise<void> => {
    const response = await fetch(
      `/api/ngo/drives/registrations/${registration.id}/attendance`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ attendanceStatus: status, volunteerHours: hours }),
      },
    );
    if (response.ok) {
      setMessage("Attendance updated.");
      await load();
    }
  };
  return (
    <section className="space-y-4 rounded-lg border border-border bg-background p-4">
      <header className="flex items-center justify-between">
        <div>
          <h3 className="font-heading font-bold">Registered volunteers</h3>
          <p className="text-xs text-muted-foreground">
            {drive.title} · {registrations.length} registered
          </p>
        </div>
        <IconClipboardCheck size={20} className="text-primary" />
      </header>
      {loading ? (
        <div className="h-20 animate-pulse rounded-md bg-muted" />
      ) : registrations.length === 0 ? (
        <p className="text-sm text-muted-foreground">No volunteers registered yet.</p>
      ) : (
        <div className="space-y-2">
          {registrations.map((registration) => (
            <div
              key={registration.id}
              className="grid gap-2 rounded-md border border-border p-3 sm:grid-cols-[1fr_150px_100px]"
            >
              <span className="self-center text-sm font-semibold">
                {registration.volunteer_name}
              </span>
              <select
                aria-label={`Attendance for ${registration.volunteer_name}`}
                value={registration.attendance_status}
                onChange={(event) =>
                  void update(
                    registration,
                    event.target.value as Registration["attendance_status"],
                    registration.volunteer_hours,
                  )
                }
                className="h-9 rounded-md border border-border bg-background px-2 text-xs"
              >
                <option value="PENDING">Pending</option>
                <option value="PRESENT">Present</option>
                <option value="ABSENT">Absent</option>
              </select>
              <input
                aria-label={`Hours for ${registration.volunteer_name}`}
                type="number"
                min="0"
                max="999.99"
                step="0.25"
                value={registration.volunteer_hours}
                onChange={(event) =>
                  void update(
                    registration,
                    registration.attendance_status,
                    Number(event.target.value),
                  )
                }
                className="h-9 rounded-md border border-border bg-background px-2 text-xs"
              />
            </div>
          ))}
        </div>
      )}
      {message ? (
        <p role="status" className="text-xs text-primary">
          {message}
        </p>
      ) : null}
    </section>
  );
}
