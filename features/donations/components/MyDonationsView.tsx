"use client";

import React from "react";
import { IconCalendar, IconCoin, IconMapPin, IconX } from "@tabler/icons-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { DonationRow } from "../services/donation.service";

function formatDate(value: string): string {
  return new Date(value).toLocaleString();
}

export function MyDonationsView(): React.JSX.Element {
  const queryClient = useQueryClient();
  const donations = useQuery({
    queryKey: ["my-donations"],
    queryFn: async (): Promise<DonationRow[]> => {
      const response = await fetch("/api/donations");
      if (!response.ok) throw new Error("Unable to load donations.");
      const payload = await response.json();
      return payload.data || [];
    },
  });
  const cancel = useMutation({
    mutationFn: async (id: string) => {
      const response = await fetch(`/api/donations/${id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Donation could not be cancelled.");
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["my-donations"] }),
  });
  if (donations.isLoading)
    return (
      <div className="animate-pulse space-y-3">
        <div className="h-20 rounded-xl bg-muted" />
        <div className="h-20 rounded-xl bg-muted" />
      </div>
    );
  if (donations.isError)
    return (
      <div className="rounded-xl border border-destructive/20 bg-destructive/10 p-4 text-sm text-destructive">
        Unable to load your donations.{" "}
        <button onClick={() => donations.refetch()} className="font-semibold underline">
          Retry
        </button>
      </div>
    );
  if (!donations.data?.length)
    return (
      <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
        <IconCoin className="mx-auto mb-2" size={28} />
        Your donations will appear here.
      </div>
    );
  return (
    <div className="space-y-3">
      {donations.data.map((donation) => (
        <article
          key={donation.id}
          className="rounded-xl border border-border bg-card p-5 shadow-xs"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="font-heading font-bold text-foreground">{donation.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {donation.quantity} {donation.unit} · {donation.donation_type}
              </p>
            </div>
            <span
              className={`rounded-md px-2.5 py-1 text-xs font-semibold uppercase tracking-wider ${
                donation.status === "ACTIVE"
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                  : "bg-muted text-muted-foreground border border-border"
              }`}
            >
              {donation.status}
            </span>
          </div>
          <p className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
            <IconMapPin size={14} />
            {donation.address}
          </p>
          <p className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
            <IconCalendar size={14} />
            Available until {formatDate(donation.available_until)}
          </p>
          {donation.status === "ACTIVE" && (
            <button
              disabled={cancel.isPending}
              onClick={() => cancel.mutate(donation.id)}
              className="mt-3 inline-flex min-h-10 items-center gap-1.5 rounded-md border border-destructive/30 px-3 text-xs font-semibold text-destructive hover:bg-destructive/10 disabled:opacity-60 transition-colors"
            >
              <IconX size={15} />
              Cancel donation
            </button>
          )}
        </article>
      ))}
    </div>
  );
}
