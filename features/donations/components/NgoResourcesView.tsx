"use client";

import React, { useState } from "react";
import {
  IconLoader2,
  IconBoxSeam,
  IconUser,
  IconClock,
  IconRefresh,
  IconPackage,
  IconHistory,
  IconShieldLock,
} from "@tabler/icons-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AllocateResourceModal,
  ResourceDistributionHistoryModal,
  type TargetResource,
} from "@/features/allocations";
import {
  useResourceForecasts,
  ResourceStockoutBadge,
  ResourceForecastModal,
  type ResourceForecastDTO,
} from "@/features/intelligence";

interface NgoResource {
  id: string;
  ngo_id: string;
  donation_id: string;
  claim_id: string;
  title: string;
  category: string;
  quantity: number;
  allocated_quantity?: number;
  unit: string;
  status: string;
  received_at: string;
  details: Record<string, string | number | boolean> | null;
  received_by_profile: { id: string; full_name: string } | null;
}

const formatDate = (value: string): string =>
  new Date(value).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });

interface NgoResourcesViewProps {
  isAdmin?: boolean;
}

export function NgoResourcesView({
  isAdmin = false,
}: NgoResourcesViewProps): React.JSX.Element {
  const [allocatingTarget, setAllocatingTarget] = useState<TargetResource | null>(null);
  const [historyTarget, setHistoryTarget] = useState<TargetResource | null>(null);
  const [selectedForecast, setSelectedForecast] = useState<ResourceForecastDTO | null>(
    null,
  );
  const queryClient = useQueryClient();

  const { data: forecastData } = useResourceForecasts();

  const resources = useQuery({
    queryKey: ["ngo-resources"],
    queryFn: async (): Promise<NgoResource[]> => {
      const res = await fetch("/api/ngo/resources");
      if (!res.ok) throw new Error("Failed to load resources.");
      const json = await res.json();
      return json.data || [];
    },
  });

  const handleAllocationSuccess = () => {
    void queryClient.invalidateQueries({ queryKey: ["ngo-resources"] });
  };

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
    <>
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

        {resources.data.map((resource) => {
          const total = Number(resource.quantity);
          const allocated = Number(resource.allocated_quantity || 0);
          const remaining = Math.max(0, total - allocated);
          const isFullyAllocated = remaining <= 0;

          const target: TargetResource = {
            id: resource.id,
            title: resource.title,
            category: resource.category,
            quantity: total,
            allocated_quantity: allocated,
            unit: resource.unit,
            status: resource.status,
          };

          return (
            <article
              key={resource.id}
              className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <h3 className="font-heading text-sm font-bold text-foreground">
                      {total} {resource.unit} · {resource.title}
                    </h3>
                    <span
                      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        isFullyAllocated
                          ? "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                          : allocated > 0
                            ? "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300"
                            : "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                      }`}
                    >
                      {isFullyAllocated
                        ? "ALLOCATED"
                        : allocated > 0
                          ? "PARTIALLY ALLOCATED"
                          : "AVAILABLE"}
                    </span>
                    {(() => {
                      const forecast = forecastData?.forecasts.find(
                        (f) => f.resourceId === resource.id,
                      );
                      return (
                        <ResourceStockoutBadge
                          forecast={forecast}
                          onClick={() => forecast && setSelectedForecast(forecast)}
                        />
                      );
                    })()}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Category:{" "}
                    <strong className="text-foreground">{resource.category}</strong>
                  </p>
                </div>

                <div className="text-right space-y-0.5">
                  <p className="text-xs font-semibold text-foreground">
                    {remaining} {resource.unit} available
                  </p>
                  {allocated > 0 && (
                    <p className="text-[11px] text-muted-foreground">
                      {allocated} {resource.unit} allocated
                    </p>
                  )}
                </div>
              </div>

              <div className="grid gap-1.5 text-xs text-muted-foreground sm:grid-cols-2 pt-2 border-t border-border/40">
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

              {/* Action buttons */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {isAdmin ? (
                  <button
                    type="button"
                    disabled={isFullyAllocated}
                    onClick={() => setAllocatingTarget(target)}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <IconPackage size={14} />
                    {isFullyAllocated
                      ? "All Units Distributed"
                      : "Allocate to Beneficiary"}
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-muted/40 px-2.5 py-1.5 text-xs text-muted-foreground">
                    <IconShieldLock size={13} />
                    NGO Admin only to allocate
                  </span>
                )}

                <button
                  type="button"
                  onClick={() => setHistoryTarget(target)}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-medium text-foreground hover:bg-muted transition-colors"
                >
                  <IconHistory size={14} />
                  Distribution History
                </button>
              </div>
            </article>
          );
        })}
      </div>

      <AllocateResourceModal
        resource={allocatingTarget}
        isOpen={allocatingTarget !== null}
        onClose={() => setAllocatingTarget(null)}
        onSuccess={handleAllocationSuccess}
      />

      <ResourceDistributionHistoryModal
        resource={historyTarget}
        isOpen={historyTarget !== null}
        onClose={() => setHistoryTarget(null)}
      />

      <ResourceForecastModal
        forecast={selectedForecast}
        isOpen={selectedForecast !== null}
        onClose={() => setSelectedForecast(null)}
      />
    </>
  );
}
