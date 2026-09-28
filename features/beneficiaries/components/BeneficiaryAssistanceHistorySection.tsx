"use client";

import React from "react";
import {
  IconPackage,
  IconClock,
  IconRefresh,
  IconPackageOff,
  IconBuildingCommunity,
} from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import type { BeneficiaryAssistanceHistoryItem } from "@/features/allocations";

interface BeneficiaryAssistanceHistorySectionProps {
  beneficiaryId: string;
}

export function BeneficiaryAssistanceHistorySection({
  beneficiaryId,
}: BeneficiaryAssistanceHistorySectionProps): React.JSX.Element {
  const historyQuery = useQuery({
    queryKey: ["beneficiary-assistance-history", beneficiaryId],
    queryFn: async (): Promise<BeneficiaryAssistanceHistoryItem[]> => {
      const res = await fetch(
        `/api/ngo/beneficiaries/${beneficiaryId}/assistance-history`,
      );
      if (!res.ok) throw new Error("Failed to load assistance history.");
      const json = await res.json();
      return json.data || [];
    },
    enabled: Boolean(beneficiaryId),
  });

  return (
    <div className="mt-6 border-t border-border pt-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-heading text-xs font-bold uppercase tracking-wider text-foreground">
          Resource Distribution History
        </h3>
        {historyQuery.data && historyQuery.data.length > 0 && (
          <span className="text-[11px] text-muted-foreground font-medium">
            {historyQuery.data.length} record{historyQuery.data.length === 1 ? "" : "s"}
          </span>
        )}
      </div>

      {historyQuery.isLoading && (
        <div className="space-y-2">
          <div className="h-16 animate-pulse rounded-md bg-muted" />
          <div className="h-16 animate-pulse rounded-md bg-muted" />
        </div>
      )}

      {historyQuery.isError && (
        <div className="rounded-md border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive flex items-center justify-between">
          <span>Failed to load assistance history.</span>
          <button
            type="button"
            onClick={() => historyQuery.refetch()}
            className="inline-flex items-center gap-1 font-semibold underline"
          >
            <IconRefresh size={13} /> Retry
          </button>
        </div>
      )}

      {historyQuery.data && historyQuery.data.length === 0 && (
        <div className="rounded-md border border-dashed border-border bg-card p-6 text-center text-xs text-muted-foreground flex flex-col items-center gap-1.5">
          <IconPackageOff size={24} className="text-muted-foreground/60" />
          <p className="font-medium text-foreground">
            No resource distribution records yet.
          </p>
          <p className="text-[11px] text-muted-foreground/80 max-w-sm">
            When food relief packages and supplies are allocated to this beneficiary,
            verified distribution logs will appear here.
          </p>
        </div>
      )}

      {historyQuery.data && historyQuery.data.length > 0 && (
        <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
          {historyQuery.data.map((item) => (
            <div
              key={item.id}
              className={`rounded-md border p-3 text-xs space-y-1.5 shadow-2xs ${
                item.is_own_ngo
                  ? "border-border bg-muted/20"
                  : "border-primary/20 bg-primary/5"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-1.5 font-semibold text-foreground">
                  <IconPackage size={14} className="text-primary shrink-0" />
                  <span>{item.resource_title}</span>
                  <span className="rounded bg-muted px-1.5 py-0.2 text-[10px] font-normal text-muted-foreground">
                    {item.category}
                  </span>
                </div>
                <span className="font-bold text-primary">
                  {item.quantity} {item.unit}
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground pt-1 border-t border-border/40">
                <span className="inline-flex items-center gap-1">
                  <IconBuildingCommunity size={12} />
                  {item.ngo_name}
                </span>
                <span className="inline-flex items-center gap-1">
                  <IconClock size={12} />
                  {new Date(item.distributed_at).toLocaleDateString([], {
                    dateStyle: "medium",
                  })}
                </span>
              </div>

              {item.notes && (
                <p className="text-[11px] text-muted-foreground italic pt-0.5">
                  &ldquo;{item.notes}&rdquo;
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
