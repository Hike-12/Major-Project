"use client";

import React from "react";
import {
  IconLoader2,
  IconBoxSeam,
  IconUser,
  IconClock,
  IconRefresh,
  IconInfoCircle,
} from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";

interface NgoResource {
  id: string;
  ngo_id: string;
  donation_id: string;
  claim_id: string;
  title: string;
  category: string;
  quantity: number;
  unit: string;
  status: string;
  received_at: string;
  details: Record<string, string | number | boolean> | null;
  received_by_profile: { id: string; full_name: string } | null;
}

const formatDate = (value: string): string =>
  new Date(value).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });

export function NgoResourcesView(): React.JSX.Element {
  const resources = useQuery({
    queryKey: ["ngo-resources"],
    queryFn: async (): Promise<NgoResource[]> => {
      const res = await fetch("/api/ngo/resources");
      if (!res.ok) throw new Error("Failed to load resources.");
      const json = await res.json();
      return json.data || [];
    },
  });

  if (resources.isLoading) {
    return (
      <div className="space-y-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-24 animate-pulse rounded-xl bg-muted" />
        ))}
      </div>
    );
  }

  if (resources.isError) {
    return (
      <div className="rounded-xl border border-destructive/20 bg-destructive/10 p-4 text-sm text-destructive flex items-center justify-between gap-3">
        <span>Could not load NGO resources.</span>
        <button
          onClick={() => void resources.refetch()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-destructive/30 px-3 py-1.5 text-xs font-semibold hover:bg-destructive/10 transition-colors"
        >
          <IconRefresh size={13} />
          Retry
        </button>
      </div>
    );
  }

  if (!resources.data?.length) {
    return (
      <div className="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
        <IconBoxSeam className="mx-auto mb-3 text-muted-foreground/50" size={32} />
        <p className="font-medium">No resources received yet.</p>
        <p className="text-xs mt-1">
          Resources appear here after your team confirms receipt of claimed donations.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-heading text-xl font-bold text-foreground">
            NGO Resources
          </h2>
          <p className="text-sm text-muted-foreground">
            {resources.data.length} resource batch
            {resources.data.length === 1 ? "" : "es"} received
          </p>
        </div>
        <button
          onClick={() => void resources.refetch()}
          className="inline-flex items-center gap-1.5 min-h-10 rounded-md border border-border px-3 text-xs font-semibold hover:bg-muted transition-colors"
        >
          {resources.isFetching ? (
            <IconLoader2 size={13} className="animate-spin" />
          ) : (
            <IconRefresh size={13} />
          )}
          Refresh
        </button>
      </div>

      {/* Allocation upcoming notice */}
      <div className="rounded-lg border border-muted-foreground/20 bg-muted/30 p-3 flex items-start gap-2.5 text-xs text-muted-foreground">
        <IconInfoCircle size={16} className="shrink-0 mt-0.5" />
        <p>
          These resources are{" "}
          <strong className="text-foreground">ready for beneficiary allocation</strong>.
          Distribution tooling is coming in a future release.
        </p>
      </div>

      {resources.data.map((resource) => (
        <article
          key={resource.id}
          className="rounded-xl border border-border bg-card p-5 shadow-xs"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <h3 className="font-heading text-sm font-bold text-foreground">
                  {resource.quantity} {resource.unit} · {resource.title}
                </h3>
                <span className="inline-flex items-center rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                  {resource.status}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                Category: <strong className="text-foreground">{resource.category}</strong>
              </p>
            </div>

            <div className="text-right space-y-0.5">
              <p className="text-xs font-semibold text-foreground">
                {resource.quantity} {resource.unit} available
              </p>
            </div>
          </div>

          <div className="mt-3 grid gap-1.5 text-xs text-muted-foreground sm:grid-cols-2">
            {resource.received_by_profile && (
              <span className="inline-flex items-center gap-1">
                <IconUser size={13} />
                Received by {resource.received_by_profile.full_name}
              </span>
            )}
            <span className="inline-flex items-center gap-1">
              <IconClock size={13} />
              {formatDate(resource.received_at)}
            </span>
          </div>
        </article>
      ))}
    </div>
  );
}
