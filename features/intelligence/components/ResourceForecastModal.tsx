"use client";

import React from "react";
import {
  IconX,
  IconChartBar,
  IconClock,
  IconBox,
  IconCheck,
  IconInfoCircle,
  IconAlertTriangle,
} from "@tabler/icons-react";
import type { ResourceForecastDTO } from "../types/forecast.types";

interface ResourceForecastModalProps {
  forecast: ResourceForecastDTO | null;
  isOpen: boolean;
  onClose: () => void;
}

export function ResourceForecastModal({
  forecast,
  isOpen,
  onClose,
}: ResourceForecastModalProps): React.JSX.Element | null {
  if (!isOpen || !forecast) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-xs">
      <div className="relative w-full max-w-lg rounded-xl border border-border bg-card p-6 shadow-lg space-y-5 animate-in fade-in zoom-in-95">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-border pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-md bg-primary/10 text-primary">
                <IconChartBar size={18} />
              </span>
              <h3 className="font-heading text-lg font-bold text-foreground">
                Stockout Depletion Forecast
              </h3>
            </div>
            <p className="text-xs text-muted-foreground">
              {forecast.title} · {forecast.category} ({forecast.unit})
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg border border-border hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
          >
            <IconX size={16} />
          </button>
        </div>

        {/* Core Metrics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div className="rounded-lg border border-border/80 bg-muted/20 p-3 space-y-1">
            <span className="text-[11px] text-muted-foreground flex items-center gap-1">
              <IconBox size={13} /> Remaining
            </span>
            <p className="font-heading text-base font-bold text-foreground">
              {forecast.remainingQuantity} {forecast.unit}
            </p>
          </div>

          <div className="rounded-lg border border-border/80 bg-muted/20 p-3 space-y-1">
            <span className="text-[11px] text-muted-foreground flex items-center gap-1">
              <IconClock size={13} /> Daily Outflow
            </span>
            <p className="font-heading text-base font-bold text-foreground">
              ~{forecast.dailyDistributionRate} {forecast.unit}/day
            </p>
          </div>

          <div className="rounded-lg border border-border/80 bg-muted/20 p-3 space-y-1 col-span-2 sm:col-span-1">
            <span className="text-[11px] text-muted-foreground">Estimated Runway</span>
            <p className="font-heading text-base font-bold text-primary">
              {forecast.estimatedRunwayDays !== null
                ? `~${forecast.estimatedRunwayDays} days`
                : "N/A"}
            </p>
          </div>
        </div>

        {/* Stockout Date Notice */}
        {forecast.projectedStockoutDate && (
          <div className="rounded-lg border border-border bg-card p-3 flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Projected Stockout Date:</span>
            <strong className="text-foreground font-mono">
              {forecast.projectedStockoutDate}
            </strong>
          </div>
        )}

        {/* Structured Evidence Section */}
        <div className="rounded-lg border border-border bg-muted/10 p-4 space-y-2 text-xs">
          <p className="font-semibold text-foreground flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-muted-foreground">
            <IconInfoCircle size={14} className="text-primary" />
            Statistical Evidence &amp; Calculation:
          </p>
          <ul className="space-y-1.5 text-muted-foreground">
            {forecast.evidence.map((item, idx) => (
              <li key={idx} className="flex items-start gap-1.5">
                <IconCheck
                  size={14}
                  className="text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          {forecast.insufficientDataReason && (
            <p className="pt-2 text-amber-600 dark:text-amber-400 border-t border-border/40 text-[11px]">
              {forecast.insufficientDataReason}
            </p>
          )}

          {forecast.limitations && (
            <div className="pt-2 border-t border-border/40 text-[11px] text-muted-foreground flex items-start gap-1">
              <IconAlertTriangle size={13} className="text-amber-500 shrink-0 mt-0.5" />
              <span>{forecast.limitations.join(" ")}</span>
            </div>
          )}
        </div>

        {/* Advisory Footer */}
        <div className="flex items-center justify-between pt-2 border-t border-border text-[11px] text-muted-foreground">
          <span>
            Advisory projection based on {forecast.historicalWindowDays}-day history.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg border border-border bg-card text-xs font-semibold text-foreground hover:bg-muted transition-colors"
          >
            Dismiss
          </button>
        </div>
      </div>
    </div>
  );
}
