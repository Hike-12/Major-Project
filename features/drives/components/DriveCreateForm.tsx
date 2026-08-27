"use client";

import React, { useState } from "react";
import { IconCurrentLocation, IconMapPin } from "@tabler/icons-react";
import { driveCategories } from "../schemas";
import { Select } from "@/components/ui/Select";

const labels: Record<string, string> = {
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

type LocationResult = {
  id: string;
  displayName: string;
  latitude: number;
  longitude: number;
};

export function DriveCreateForm({
  onCreated,
}: {
  onCreated: () => void;
}): React.JSX.Element {
  const [location, setLocation] = useState<LocationResult | null>(null);
  const [search, setSearch] = useState("");
  const [results, setResults] = useState<LocationResult[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [category, setCategory] = useState<(typeof driveCategories)[number]>(
    driveCategories[0],
  );

  const searchLocation = async (value: string): Promise<void> => {
    setSearch(value);
    if (value.length < 2) {
      setResults([]);
      return;
    }
    try {
      const response = await fetch(
        `/api/locations/search?q=${encodeURIComponent(value)}`,
      );
      const payload = (await response.json()) as { data?: LocationResult[] };
      setResults(payload.data || []);
    } catch {
      setResults([]);
    }
  };

  const useCurrentLocation = (): void =>
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const loc: LocationResult = {
          id: "current",
          displayName: "Current Location",
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        };
        setLocation(loc);
        setSearch("Current Location");
      },
      () => {
        setMessage("Unable to retrieve current location. Please type an address.");
      },
    );

  const submit = async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    setBusy(true);
    setMessage(null);

    const addressText = search.trim();
    if (!addressText) {
      setMessage("Please enter an event address / location.");
      setBusy(false);
      return;
    }

    const lat = location?.latitude ?? 0;
    const lng = location?.longitude ?? 0;
    const locationName = location?.displayName || addressText;

    const response = await fetch("/api/ngo/drives", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: form.get("title"),
        category,
        description: form.get("description"),
        locationName,
        address: addressText,
        latitude: lat,
        longitude: lng,
        eventDate: form.get("eventDate"),
        startTime: form.get("startTime"),
        endTime: form.get("endTime"),
        registrationDeadline: new Date(
          String(form.get("registrationDeadline")),
        ).toISOString(),
        maxVolunteers: 100,
        minVolunteers: 1,
        requiredSkills: [],
        ageRequirement: null,
        volunteerRequirements: null,
        equipmentProvided: null,
        specialInstructions: null,
        status: "PUBLISHED",
      }),
    });

    const payload = (await response.json()) as { error?: { message?: string } };
    setBusy(false);
    if (!response.ok) {
      setMessage(payload.error?.message || "Drive could not be created.");
      return;
    }
    formElement.reset();
    setLocation(null);
    setSearch("");
    setMessage("Drive created successfully.");
    onCreated();
  };

  const field = (
    name: string,
    label: string,
    type = "text",
    required = false,
  ): React.JSX.Element => (
    <label className="space-y-1.5 text-sm font-medium text-foreground">
      <span>
        {label}
        {required ? " *" : ""}
      </span>
      <input
        name={name}
        type={type}
        required={required}
        className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
      />
    </label>
  );

  return (
    <form onSubmit={(event) => void submit(event)} className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        {field("title", "Drive title", "text", true)}
        <label className="space-y-1.5 text-sm font-medium text-foreground">
          <span>Category *</span>
          <Select
            value={category}
            onChange={(val) => setCategory(val as (typeof driveCategories)[number])}
            options={driveCategories.map((cat) => ({
              value: cat,
              label: labels[cat] || cat,
            }))}
          />
        </label>
        <label className="space-y-1.5 text-sm font-medium text-foreground sm:col-span-2">
          <span>Description *</span>
          <textarea
            name="description"
            required
            rows={4}
            placeholder="Describe the cause, objectives, and what volunteers will be doing..."
            className="w-full rounded-md border border-border bg-background p-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </label>
        {field("eventDate", "Event date", "date", true)}
        {field("registrationDeadline", "Registration deadline", "datetime-local", true)}
        {field("startTime", "Start time", "time", true)}
        {field("endTime", "End time", "time", true)}
      </div>

      <section className="space-y-3 border-t border-border pt-5">
        <label className="block space-y-1.5 text-sm font-medium text-foreground">
          <span>Location &amp; Address *</span>
          <div className="flex gap-2">
            <input
              value={search}
              onChange={(event) => void searchLocation(event.target.value)}
              placeholder="Search or enter location address"
              required
              className="h-10 flex-1 rounded-md border border-border bg-background px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
            <button
              type="button"
              onClick={useCurrentLocation}
              className="inline-flex min-h-10 items-center gap-2 rounded-md border border-border px-3 text-xs font-semibold hover:bg-muted"
            >
              <IconCurrentLocation size={15} />
              Use current
            </button>
          </div>
        </label>
        {results.length > 0 ? (
          <div className="divide-y divide-border rounded-md border border-border bg-card shadow-sm">
            {results.slice(0, 5).map((result) => (
              <button
                type="button"
                key={result.id}
                onClick={() => {
                  setLocation(result);
                  setResults([]);
                  setSearch(result.displayName);
                }}
                className="block w-full p-2.5 text-left text-sm hover:bg-muted"
              >
                {result.displayName}
              </button>
            ))}
          </div>
        ) : null}
        {location ? (
          <p className="flex items-center gap-2 text-xs text-muted-foreground">
            <IconMapPin size={15} className="text-primary" />
            <span>
              {location.displayName} ({location.latitude.toFixed(4)},{" "}
              {location.longitude.toFixed(4)})
            </span>
          </p>
        ) : null}
      </section>

      {message ? (
        <p
          role="status"
          className={`rounded-md p-3 text-sm ${
            message.includes("successfully")
              ? "bg-emerald-50 text-emerald-700"
              : "bg-destructive/10 text-destructive"
          }`}
        >
          {message}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={busy}
        className="min-h-11 rounded-md bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
      >
        {busy ? "Saving drive..." : "Create drive"}
      </button>
    </form>
  );
}
