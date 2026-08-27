"use client";

import React, { useState } from "react";
import {
  IconCalendar,
  IconClock,
  IconMapPin,
  IconPhoto,
  IconX,
} from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";

type NearbyDonation = {
  id: string;
  title: string;
  donation_type: string;
  description: string | null;
  quantity: number;
  unit: string;
  donor_type: string;
  address: string;
  distance_km: number;
  available_from: string;
  available_until: string;
  expiry_at: string | null;
  images: string[];
  special_instructions: string | null;
  details: Record<string, string | number | boolean>;
};
const formatDate = (value: string): string =>
  new Date(value).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });

export function NgoAvailableDonationsView(): React.JSX.Element {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const donations = useQuery({
    queryKey: ["ngo-available-donations"],
    queryFn: async (): Promise<NearbyDonation[]> => {
      const response = await fetch("/api/ngo/donations");
      if (!response.ok) throw new Error("Unable to load nearby donations.");
      const payload = await response.json();
      return payload.data || [];
    },
  });
  if (donations.isLoading)
    return (
      <div className="animate-pulse space-y-3">
        <div className="h-28 rounded-xl bg-muted" />
        <div className="h-28 rounded-xl bg-muted" />
      </div>
    );
  if (donations.isError)
    return (
      <div className="rounded-xl border border-destructive/20 bg-destructive/10 p-4 text-sm text-destructive">
        Nearby donations could not be loaded.{" "}
        <button onClick={() => donations.refetch()} className="font-semibold underline">
          Retry
        </button>
      </div>
    );
  if (!donations.data?.length)
    return (
      <div className="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
        <IconMapPin className="mx-auto mb-2" size={30} />
        No active donations are available within 10 km.
      </div>
    );
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-heading text-xl font-bold text-foreground">
            Available Donations
          </h2>
          <p className="text-sm text-muted-foreground">
            {donations.data.length} nearby donation
            {donations.data.length === 1 ? "" : "s"}
          </p>
        </div>
        <button
          onClick={() => donations.refetch()}
          className="min-h-10 rounded-md border border-border px-3 text-xs font-semibold hover:bg-muted transition-colors"
        >
          Refresh
        </button>
      </div>
      {donations.data.map((donation) => (
        <article
          key={donation.id}
          className={`rounded-xl border p-5 shadow-xs ${donation.donation_type === "FOOD" && donation.expiry_at ? "border-amber-400/60 bg-amber-50/40" : "border-border bg-card"}`}
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="font-heading text-base font-bold">
                {donation.quantity} {donation.unit} {donation.title}
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {donation.donation_type} ·{" "}
                {String(
                  donation.details.dietaryType ||
                    donation.details.condition ||
                    donation.donor_type,
                )}
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-sm font-semibold text-primary">
              <IconMapPin size={15} />
              {donation.distance_km.toFixed(1)} km away
            </span>
          </div>
          <div className="mt-3 grid gap-1 text-xs text-muted-foreground sm:grid-cols-2">
            <span className="inline-flex items-center gap-1">
              <IconClock size={14} />
              Available until {formatDate(donation.available_until)}
            </span>
            {donation.expiry_at && (
              <span className="inline-flex items-center gap-1">
                <IconCalendar size={14} />
                Expires {formatDate(donation.expiry_at)}
              </span>
            )}
          </div>
          <button
            onClick={() => setSelectedId(selectedId === donation.id ? null : donation.id)}
            className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground"
          >
            {selectedId === donation.id ? <IconX size={15} /> : null}
            {selectedId === donation.id ? "Close details" : "View details"}
          </button>
          {selectedId === donation.id && (
            <div className="mt-4 space-y-3 border-t border-border pt-4 text-sm">
              <p>
                <strong>Description:</strong>{" "}
                {donation.description || "No description provided."}
              </p>
              <p>
                <strong>Donor type:</strong> {donation.donor_type}
              </p>
              <p>
                <strong>Location:</strong> {donation.address} (
                {donation.distance_km.toFixed(1)} km away)
              </p>
              <p>
                <strong>Available:</strong> {formatDate(donation.available_from)} to{" "}
                {formatDate(donation.available_until)}
              </p>
              {donation.special_instructions && (
                <p>
                  <strong>Special instructions:</strong> {donation.special_instructions}
                </p>
              )}
              {donation.images.length > 0 && (
                <div className="flex items-center gap-2 text-muted-foreground">
                  <IconPhoto size={16} />
                  {donation.images.length} image{donation.images.length === 1 ? "" : "s"}{" "}
                  attached
                </div>
              )}
            </div>
          )}
        </article>
      ))}
    </div>
  );
}
