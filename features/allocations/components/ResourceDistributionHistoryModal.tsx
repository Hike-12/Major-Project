"use client";

import React, { useEffect } from "react";
import {
  IconX,
  IconHistory,
  IconClock,
  IconUser,
  IconRefresh,
  IconPackageOff,
} from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import type { ResourceDistributionItem } from "../types/allocation.types";

interface ResourceHistoryTarget {
  id: string;
  title: string;
  category: string;
  quantity: number;
  allocated_quantity: number;
  unit: string;
}

interface ResourceDistributionHistoryModalProps {
  resource: ResourceHistoryTarget | null;
  isOpen: boolean;
  onClose: () => void;
}

export function ResourceDistributionHistoryModal({
  resource,
  isOpen,
  onClose,
}: ResourceDistributionHistoryModalProps): React.JSX.Element | null {
  const historyQuery = useQuery({
    queryKey: ["resource-distribution-history", resource?.id],
    queryFn: async (): Promise<ResourceDistributionItem[]> => {
      if (!resource?.id) return [];
      const res = await fetch(`/api/ngo/resources/${resource.id}/history`);
      if (!res.ok) throw new Error("Failed to load distribution history.");
      const json = await res.json();
      return json.data || [];
    },
    enabled: isOpen && Boolean(resource?.id),
  });

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !resource) return null;

  const remaining = Number(resource.quantity) - Number(resource.allocated_quantity);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-labelledby="resource-history-title"
    >
      <div className="relative w-full max-w-xl rounded-xl border border-border bg-card shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border px-6 py-4 bg-muted/20">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <IconHistory size={18} aria-hidden />
            </div>
            <div>
              <h2
                id="resource-history-title"
                className="font-heading text-base font-bold text-foreground"
              >
                Resource Allocation History
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                {resource.title} · {resource.category}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
          >
            <IconX size={18} />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-4 overflow-y-auto">
          {/* Inventory Breakdown */}
          <div className="grid grid-cols-3 gap-2 rounded-lg border border-border bg-muted/20 p-3 text-center text-xs">
            <div>
              <p className="text-muted-foreground text-[11px]">Total Received</p>
              <p className="font-bold text-foreground text-sm mt-0.5">
                {resource.quantity} {resource.unit}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground text-[11px]">Allocated</p>
              <p className="font-bold text-primary text-sm mt-0.5">
                {resource.allocated_quantity} {resource.unit}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground text-[11px]">Remaining</p>
              <p className="font-bold text-foreground text-sm mt-0.5">
                {remaining} {resource.unit}
              </p>
            </div>
          </div>

          {/* History List */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-foreground uppercase tracking-wider">
              Completed Distributions
            </h3>

            {historyQuery.isLoading && (
              <div className="space-y-2">
                {[0, 1].map((i) => (
                  <div key={i} className="h-16 animate-pulse rounded-lg bg-muted" />
                ))}
              </div>
            )}

            {historyQuery.isError && (
              <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive flex items-center justify-between">
                <span>Failed to load distribution history.</span>
                <button
                  onClick={() => historyQuery.refetch()}
                  className="inline-flex items-center gap-1 font-semibold underline"
                >
                  <IconRefresh size={13} /> Retry
                </button>
              </div>
            )}

            {historyQuery.data && historyQuery.data.length === 0 && (
              <div className="rounded-lg border border-dashed border-border p-8 text-center text-xs text-muted-foreground">
                <IconPackageOff
                  className="mx-auto mb-2 text-muted-foreground/50"
                  size={26}
                />
                <p className="font-medium">
                  No distributions recorded yet for this resource batch.
                </p>
                <p className="text-[11px] mt-0.5">
                  Allocate units to beneficiaries to see distribution records here.
                </p>
              </div>
            )}

            {historyQuery.data?.map((item) => (
              <div
                key={item.id}
                className="rounded-lg border border-border bg-card p-3.5 space-y-1.5 shadow-2xs text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <IconUser size={14} className="text-primary shrink-0" />
                    <span className="font-bold text-foreground">
                      {item.beneficiary?.full_name || "Unknown Beneficiary"}
                    </span>
                  </div>
                  <span className="font-bold text-primary text-sm">
                    {item.quantity} {item.unit}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground pt-1 border-t border-border/40">
                  <span className="inline-flex items-center gap-1">
                    <IconClock size={12} />
                    {new Date(item.distributed_at).toLocaleDateString([], {
                      dateStyle: "medium",
                    })}
                  </span>
                  {item.distributed_by_profile && (
                    <span>Distributed by {item.distributed_by_profile.full_name}</span>
                  )}
                </div>

                {item.notes && (
                  <p className="text-[11px] text-muted-foreground italic pt-0.5">
                    &ldquo;{item.notes}&rdquo;
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end border-t border-border px-6 py-3.5 bg-muted/10">
          <button
            type="button"
            onClick={onClose}
            className="min-h-9 rounded-lg border border-border px-4 text-xs font-semibold text-foreground hover:bg-muted transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
