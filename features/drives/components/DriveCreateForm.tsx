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
  const [status, setStatus] = useState("DRAFT");
  const searchLocation = async (value: string): Promise<void> => {
    setSearch(value);
    if (value.length < 2) return;
    const response = await fetch(`/api/locations/search?q=${encodeURIComponent(value)}`);
    const payload = (await response.json()) as { data?: LocationResult[] };
    setResults(payload.data || []);
  };
  const useCurrentLocation = (): void =>
    navigator.geolocation.getCurrentPosition((position) =>
      setLocation({
        id: "current",
        displayName: "Current location",
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      }),
    );
  const submit = async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    setBusy(true);
    setMessage(null);
    if (!location) {
      setMessage("Choose a location before creating the drive.");
      setBusy(false);
      return;
    }
    const response = await fetch("/api/ngo/drives", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: form.get("title"),
        category: form.get("category"),
        description: form.get("description"),
        locationName: location.displayName,
        address: form.get("address"),
        latitude: location.latitude,
        longitude: location.longitude,
        eventDate: form.get("eventDate"),
        startTime: form.get("startTime"),
        endTime: form.get("endTime"),
        registrationDeadline: new Date(
          String(form.get("registrationDeadline")),
        ).toISOString(),
        maxVolunteers: Number(form.get("maxVolunteers")),
        minVolunteers: Number(form.get("minVolunteers")),
        requiredSkills: String(form.get("requiredSkills") || "")
          .split(",")
          .map((value) => value.trim())
          .filter(Boolean),
        ageRequirement: form.get("ageRequirement") || null,
        volunteerRequirements: form.get("volunteerRequirements") || null,
        equipmentProvided: form.get("equipmentProvided") || null,
        specialInstructions: form.get("specialInstructions") || null,
        status: form.get("status"),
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
    setMessage("Drive created successfully.");
    onCreated();
  };
  const field = (
    name: string,
    label: string,
    type = "text",
    required = false,
  ): React.JSX.Element => (
    <label className="space-y-1 text-sm font-medium">
      {label}
      <input
        name={name}
        type={type}
        required={required}
        className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm"
      />
    </label>
  );
  return (
    <form onSubmit={(event) => void submit(event)} className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        {field("title", "Drive title", "text", true)}
        <label className="space-y-1 text-sm font-medium">
          Category
          <input type="hidden" name="category" value={category} />
          <Select
            value={category}
            onChange={(val) => setCategory(val as (typeof driveCategories)[number])}
            options={driveCategories.map((cat) => ({
              value: cat,
              label: labels[cat] || cat,
            }))}
          />
        </label>
        <label className="space-y-1 text-sm font-medium sm:col-span-2">
          Description
          <textarea
            name="description"
            required
            rows={4}
            className="w-full rounded-md border border-border bg-background p-3 text-sm"
          />
        </label>
        {field("eventDate", "Event date", "date", true)}
        {field("registrationDeadline", "Registration deadline", "datetime-local", true)}
        {field("startTime", "Start time", "time", true)}
        {field("endTime", "End time", "time", true)}
        {field("maxVolunteers", "Maximum volunteers", "number", true)}
        {field("minVolunteers", "Minimum volunteers", "number", true)}
        {field("requiredSkills", "Required skills (comma separated)")}
        <label className="space-y-1 text-sm font-medium">
          Publish now
          <input type="hidden" name="status" value={status} />
          <Select
            value={status}
            onChange={(val) => setStatus(val)}
            options={[
              { value: "DRAFT", label: "Save draft" },
              { value: "PUBLISHED", label: "Publish drive" },
            ]}
          />
        </label>
      </div>
      <section className="space-y-3 border-t border-border pt-5">
        <h3 className="font-heading font-bold">Location</h3>
        <div className="flex gap-2">
          <input
            value={search}
            onChange={(event) => void searchLocation(event.target.value)}
            placeholder="Search for a location"
            className="h-10 flex-1 rounded-md border border-border bg-background px-3 text-sm"
          />
          <button
            type="button"
            onClick={useCurrentLocation}
            className="inline-flex min-h-10 items-center gap-2 rounded-md border border-border px-3 text-xs font-semibold"
          >
            <IconCurrentLocation size={15} />
            Use current
          </button>
        </div>
        {results.length > 0 ? (
          <div className="divide-y divide-border rounded-md border border-border">
            {results.slice(0, 5).map((result) => (
              <button
                type="button"
                key={result.id}
                onClick={() => {
                  setLocation(result);
                  setResults([]);
                  setSearch(result.displayName);
                }}
                className="block w-full p-2 text-left text-sm hover:bg-muted"
              >
                {result.displayName}
              </button>
            ))}
          </div>
        ) : null}
        <label className="space-y-1 text-sm font-medium">
          Address
          <input
            name="address"
            required
            className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm"
          />
        </label>
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <IconMapPin size={15} />
          {location
            ? `${location.displayName} (${location.latitude.toFixed(4)}, ${location.longitude.toFixed(4)})`
            : "No coordinates selected"}
        </p>
      </section>
      <div className="grid gap-4 sm:grid-cols-2">
        {field("ageRequirement", "Age requirement")}
        {field("volunteerRequirements", "What volunteers should bring")}
        {field("equipmentProvided", "Equipment provided")}
        {field("specialInstructions", "Special instructions")}
      </div>
      {message ? (
        <p role="status" className="rounded-md bg-primary/10 p-3 text-sm">
          {message}
        </p>
      ) : null}
      <button
        disabled={busy}
        className="min-h-11 rounded-md bg-primary px-5 text-sm font-semibold text-primary-foreground disabled:opacity-50"
      >
        {busy ? "Saving drive..." : "Create drive"}
      </button>
    </form>
  );
}
