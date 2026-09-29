"use client";

import React, { useState } from "react";
import {
  IconAlertTriangle,
  IconInfoCircle,
  IconChevronDown,
  IconChevronUp,
  IconRefresh,
} from "@tabler/icons-react";
import { useOperationalAnomalies } from "../hooks/useAnomalies";

interface AnomalyAlertBannerProps {
  ngoId?: string;
}

export function AnomalyAlertBanner({
  ngoId,
}: AnomalyAlertBannerProps): React.JSX.Element | null {
  const [isExpanded, setIsExpanded] = useState(false);
  const { data, isLoading, isError, refetch, isFetching } = useOperationalAnomalies({
    ngoId,
  });

  if (isLoading || isError) {
    return null;
  }

  const anomalies = data?.anomalies || [];
  if (anomalies.length === 0) {
    return null;
  }

  return (
    <aside
      aria-label="Operational Review Notices"
      className="rounded-xl border border-amber-500/30 bg-amber-50/30 dark:bg-amber-950/20 p-4 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20">
            <IconAlertTriangle size={16} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="font-heading text-sm font-bold text-foreground">
                Operational Review Items
              </h4>
              <span className="rounded-full bg-amber-500/20 text-amber-800 dark:text-amber-300 text-[11px] font-bold px-2 py-0.5">
                {anomalies.length} Item{anomalies.length === 1 ? "" : "s"}
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Statistical activity patterns surfaced for team review.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void refetch()}
            disabled={isFetching}
            className="p-1.5 rounded-lg border border-border bg-card hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
            title="Refresh anomalies"
          >
            <IconRefresh size={14} className={isFetching ? "animate-spin" : ""} />
          </button>
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="inline-flex items-center gap-1 rounded-lg border border-border bg-card px-2.5 py-1 text-xs font-semibold text-foreground hover:bg-muted transition-colors"
          >
            {isExpanded ? <IconChevronUp size={14} /> : <IconChevronDown size={14} />}
            {isExpanded ? "Hide Details" : "Inspect Items"}
          </button>
        </div>
      </div>

      {isExpanded && (
        <div className="space-y-2.5 pt-2 border-t border-amber-500/20">
          {anomalies.map((anomaly) => (
            <div
              key={anomaly.id}
              className="rounded-lg border border-border bg-card p-3 space-y-2 text-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`px-1.5 py-0.2 rounded text-[10px] font-mono font-bold ${
                        anomaly.severity === "HIGH"
                          ? "bg-rose-500/10 text-rose-700 dark:text-rose-400"
                          : "bg-amber-500/10 text-amber-700 dark:text-amber-400"
                      }`}
                    >
                      {anomaly.severity}
                    </span>
                    <strong className="text-foreground">{anomaly.title}:</strong>
                    <span className="text-muted-foreground">
                      {anomaly.affectedEntityName}
                    </span>
                  </div>
                  <p className="text-muted-foreground text-[11px]">
                    Observed:{" "}
                    <strong className="text-foreground">{anomaly.observedValue}</strong> (
                    {anomaly.baselineValue})
                  </p>
                </div>
              </div>

              <ul className="space-y-1 text-muted-foreground text-[11px] pt-1 border-t border-border/40">
                {anomaly.evidence.map((ev, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <IconInfoCircle size={13} className="text-primary shrink-0 mt-0.5" />
                    <span>{ev}</span>
                  </li>
                ))}
              </ul>

              <p className="text-[11px] text-primary font-medium">
                Action: {anomaly.suggestedReviewAction}
              </p>
            </div>
          ))}
        </div>
      )}
    </aside>
  );
}
