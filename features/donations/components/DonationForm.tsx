"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  IconCurrentLocation,
  IconMapPin,
  IconPhoto,
  IconSearch,
} from "@tabler/icons-react";
import { donationTypes } from "../schemas";

type LocationResult = {
  id: string;
  displayName: string;
  latitude: number;
  longitude: number;
};
type DetailValues = Record<string, string | number | boolean>;

const labels: Record<(typeof donationTypes)[number], string> = {
  FOOD: "Food",
  CLOTHES: "Clothes",
  MEDICINES: "Medicines",
  BOOKS: "Books / Educational Materials",
  ELECTRONICS: "Electronics",
  HOUSEHOLD_ITEMS: "Household Items",
  OTHER: "Other",
};

export function DonationForm(): React.JSX.Element {
  const [donationType, setDonationType] =
    useState<(typeof donationTypes)[number]>("FOOD");
  const [details, setDetails] = useState<DetailValues>({});
  const [address, setAddress] = useState("");
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [results, setResults] = useState<LocationResult[]>([]);
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (search.trim().length < 2) {
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      fetch(`/api/locations/search?q=${encodeURIComponent(search)}`, {
        signal: controller.signal,
      })
        .then((response) => response.json())
        .then((payload: { data?: LocationResult[] }) => setResults(payload.data || []))
        .catch(() => setResults([]));
    }, 300);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [search]);

  const setLocation = (result: LocationResult): void => {
    setAddress(result.displayName);
    setLatitude(result.latitude);
    setLongitude(result.longitude);
    setSearch("");
    setResults([]);
  };

  const useCurrentLocation = (): void => {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setAddress("Current location");
        setLatitude(position.coords.latitude);
        setLongitude(position.coords.longitude);
        setMessage("Current location selected. Add a nearby address label if needed.");
      },
      () => setMessage("Location access was unavailable. Search for an address instead."),
    );
  };

  const updateDetail = (key: string, value: string): void => {
    setDetails((current) => ({ ...current, [key]: value }));
  };

  const detailField = (key: string, label: string, type = "text"): React.JSX.Element => (
    <label key={key} className="space-y-1 text-sm font-medium text-foreground">
      {label}
      <input
        type={type}
        value={String(details[key] || "")}
        onChange={(event) => updateDetail(key, event.target.value)}
        className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
      />
    </label>
  );

  const typeFields = (): React.JSX.Element[] => {
    if (donationType === "FOOD") {
      return [
        detailField("foodType", "Food type"),
        detailField("preparationAt", "Preparation date and time", "datetime-local"),
        detailField("bestBeforeAt", "Expiry / best before", "datetime-local"),
        detailField("dietaryType", "Dietary type (vegetarian, non-vegetarian, both)"),
        detailField("storageCondition", "Storage condition"),
        detailField("pickupDeadline", "Pickup deadline", "datetime-local"),
      ];
    }
    if (donationType === "CLOTHES")
      return [
        detailField("category", "Category"),
        detailField("condition", "Condition"),
        detailField("sizeRange", "Size range"),
      ];
    if (donationType === "MEDICINES")
      return [
        detailField("medicineName", "Medicine name"),
        detailField("expiryDate", "Expiry date", "date"),
        detailField("packagingCondition", "Packaging condition"),
        detailField("storageRequirement", "Storage requirement"),
      ];
    if (donationType === "BOOKS")
      return [
        detailField("category", "Category"),
        detailField("language", "Language"),
        detailField("condition", "Condition"),
        detailField("ageGradeLevel", "Age / grade level"),
      ];
    if (donationType === "ELECTRONICS")
      return [
        detailField("deviceType", "Device type"),
        detailField("brandModel", "Brand / model"),
        detailField("workingCondition", "Working condition"),
      ];
    return [];
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (latitude === null || longitude === null) {
      setMessage("Select a donation location before submitting.");
      return;
    }
    setIsSubmitting(true);
    setMessage("");
    const files = form
      .getAll("images")
      .filter((value): value is File => value instanceof File && value.size > 0);
    const images = await Promise.all(
      files.map(
        (file) =>
          new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result));
            reader.onerror = () => reject(new Error("Image could not be read."));
            reader.readAsDataURL(file);
          }),
      ),
    );
    const response = await fetch("/api/donations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        donationType,
        title: form.get("title"),
        description: form.get("description"),
        quantity: Number(form.get("quantity")),
        unit: form.get("unit"),
        donorType: form.get("donorType"),
        address,
        latitude,
        longitude,
        availableFrom: new Date(String(form.get("availableFrom"))).toISOString(),
        availableUntil: new Date(String(form.get("availableUntil"))).toISOString(),
        expiryAt: form.get("expiryAt")
          ? new Date(String(form.get("expiryAt"))).toISOString()
          : null,
        images,
        specialInstructions: form.get("specialInstructions"),
        details,
      }),
    });
    const payload = await response.json();
    setIsSubmitting(false);
    if (!response.ok) {
      setMessage(payload.error?.message || "Donation could not be created.");
      return;
    }
    formRef.current?.reset();
    setDetails({});
    setMessage("Donation created and shared with verified NGOs within 10 km.");
  };

  const handleSearchChange = (value: string): void => {
    setSearch(value);
    if (value.trim().length < 2) setResults([]);
  };

  return (
    <form ref={formRef} onSubmit={submit} className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-1 text-sm font-medium">
          Donation type
          <select
            value={donationType}
            onChange={(event) =>
              setDonationType(event.target.value as (typeof donationTypes)[number])
            }
            className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm"
          >
            <option value="FOOD">Food</option>
            {donationTypes.slice(1).map((type) => (
              <option key={type} value={type}>
                {labels[type]}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1 text-sm font-medium">
          Donor type
          <input
            name="donorType"
            defaultValue="Individual"
            required
            className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm"
          />
        </label>
        <label className="space-y-1 text-sm font-medium sm:col-span-2">
          Donation title
          <input
            name="title"
            required
            minLength={2}
            className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm"
          />
        </label>
        <label className="space-y-1 text-sm font-medium sm:col-span-2">
          Description
          <textarea
            name="description"
            rows={3}
            className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm"
          />
        </label>
        <label className="space-y-1 text-sm font-medium">
          Quantity
          <input
            name="quantity"
            type="number"
            min="0.01"
            step="0.01"
            required
            className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm"
          />
        </label>
        <label className="space-y-1 text-sm font-medium">
          Unit
          <input
            name="unit"
            placeholder="packets, boxes, kg"
            required
            className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm"
          />
        </label>
      </div>

      <section className="space-y-4 border-t border-border pt-6">
        <h2 className="font-heading text-lg font-bold">Availability</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="space-y-1 text-sm font-medium">
            Available from
            <input
              name="availableFrom"
              type="datetime-local"
              required
              className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm"
            />
          </label>
          <label className="space-y-1 text-sm font-medium">
            Available until
            <input
              name="availableUntil"
              type="datetime-local"
              required
              className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm"
            />
          </label>
          <label className="space-y-1 text-sm font-medium">
            Expiry time
            <input
              name="expiryAt"
              type="datetime-local"
              className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm"
            />
          </label>
        </div>
      </section>

      {typeFields().length > 0 && (
        <section className="space-y-4 border-t border-border pt-6">
          <h2 className="font-heading text-lg font-bold">
            {labels[donationType]} details
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">{typeFields()}</div>
        </section>
      )}

      <section className="space-y-4 border-t border-border pt-6">
        <h2 className="font-heading text-lg font-bold">Donation location</h2>
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <IconSearch
              className="absolute left-3 top-3 text-muted-foreground"
              size={17}
            />
            <input
              value={search}
              onChange={(event) => handleSearchChange(event.target.value)}
              placeholder="Search for an address"
              className="w-full rounded-lg border border-border bg-background py-2.5 pl-9 pr-3 text-sm"
            />
            {results.length > 0 && (
              <div className="absolute z-10 mt-1 w-full rounded-lg border border-border bg-card shadow-lg">
                {results.map((result) => (
                  <button
                    type="button"
                    key={result.id}
                    onClick={() => setLocation(result)}
                    className="block w-full px-3 py-2 text-left text-sm hover:bg-muted"
                  >
                    {result.displayName}
                  </button>
                ))}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={useCurrentLocation}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md border border-border px-3 text-sm font-semibold hover:bg-muted"
          >
            <IconCurrentLocation size={17} />
            Use current location
          </button>
        </div>
        <div className="flex items-start gap-2 rounded-lg bg-muted p-3 text-sm text-muted-foreground">
          <IconMapPin size={18} className="mt-0.5 shrink-0 text-primary" />
          {address || "Choose an address or use your current location."}
        </div>
      </section>

      <section className="grid gap-4 border-t border-border pt-6">
        <label className="space-y-1 text-sm font-medium">
          Images
          <input
            name="images"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            className="block w-full rounded-lg border border-border bg-background px-3 py-2 text-sm file:mr-3 file:border-0 file:bg-transparent"
          />
          <span className="flex items-center gap-1 text-xs font-normal text-muted-foreground">
            <IconPhoto size={14} />
            Up to 5 images
          </span>
        </label>
        <label className="space-y-1 text-sm font-medium">
          Special instructions
          <textarea
            name="specialInstructions"
            rows={3}
            className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm"
          />
        </label>
      </section>
      {message && (
        <p role="status" className="rounded-lg bg-primary/10 p-3 text-sm text-foreground">
          {message}
        </p>
      )}
      <button
        disabled={isSubmitting}
        className="rounded-md bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isSubmitting ? "Creating donation..." : "Create donation"}
      </button>
    </form>
  );
}
