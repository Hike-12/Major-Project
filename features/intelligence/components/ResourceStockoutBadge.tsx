"use client";

import React from "react";
import {
  IconAlertTriangle,
  IconAlertCircle,
  IconCheck,
  IconHelpCircle,
  IconClock,
} from "@tabler/icons-react";
import type { ResourceForecastDTO, StockoutStatus } from "../types/forecast.types";

interface ResourceStockoutBadgeProps {
  forecast?: ResourceForecastDTO;
  onClick?: () => void;
}

export function ResourceStockoutBadge({
  forecast,
  onClick,
}: ResourceStockoutBadgeProps): React.JSX.Element {
  if (!forecast) {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5 text-[11px] text-muted-foreground font-medium">
        <IconClock size={12} /> Calculating runway...
      </span>
    );
  }

  const { status, estimatedRunwayDays } = forecast;

  const getStatusConfig = (s: StockoutStatus) => {
    switch (s) {
      case "CRITICAL":
        return {
          bg: "bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/30 hover:bg-rose-500/20",
          icon: IconAlertCircle,
          label:
            estimatedRunwayDays === 0
              ? "Stock Depleted"
              : `Stockout in ~${estimatedRunwayDays} days`,
          sub: "CRITICAL",
        };
      case "ATTENTION":
        return {
          bg: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/30 hover:bg-amber-500/20",
          icon: IconAlertTriangle,
          label: `~${estimatedRunwayDays} days runway`,
          sub: "ATTENTION",
        };
      case "NORMAL":
        return {
          bg: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20",
          icon: IconCheck,
          label: `~${estimatedRunwayDays} days runway`,
          sub: "STABLE",
        };
      case "INSUFFICIENT_DATA":
      default:
        return {
          bg: "bg-slate-500/10 text-slate-700 dark:text-slate-400 border-slate-500/30 hover:bg-slate-500/20",
          icon: IconHelpCircle,
          label: "Insufficient history",
          sub: "NO VELOCITY",
        };
    }
  };

  const config = getStatusConfig(status);
  const Icon = config.icon;

  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-all shadow-2xs ${config.bg}`}
      title="Click to inspect deterministic stockout forecast and historical distribution rates"
    >
      <Icon size={13} className="shrink-0" />
      <span>{config.label}</span>
      <span className="text-[9px] opacity-75 uppercase font-mono tracking-wider ml-0.5">
        [{config.sub}]
      </span>
    </button>
  );
}
