"use client";

import React from "react";
import type { TablerIcon } from "@tabler/icons-react";
import { IconInfoCircle } from "@tabler/icons-react";

export interface MetricKpiCardProps {
  label: string;
  value: string | number;
  subtext?: string;
  icon: TablerIcon;
  iconColor?: string;
  iconBg?: string;
  trend?: {
    value: string | number;
    direction: "up" | "down" | "neutral";
    label?: string;
  };
  tooltip?: string;
  isLoading?: boolean;
  isUpdating?: boolean;
}

export function MetricKpiCard({
  label,
  value,
  subtext,
  icon: Icon,
  iconColor = "text-primary",
  iconBg = "bg-primary/10",
  trend,
  tooltip,
  isLoading = false,
  isUpdating = false,
}: MetricKpiCardProps): React.JSX.Element {
  if (isLoading) {
    return (
      <div className="p-5 rounded-xl bg-card border border-border shadow-xs animate-pulse space-y-3">
        <div className="flex items-center justify-between">
          <div className="h-4 w-24 bg-muted rounded-md" />
          <div className="h-9 w-9 bg-muted rounded-lg" />
        </div>
        <div className="h-7 w-20 bg-muted rounded-md" />
        <div className="h-3 w-32 bg-muted rounded-md" />
      </div>
    );
  }

  return (
    <div
      className={`p-5 rounded-xl bg-card border border-border shadow-xs flex flex-col justify-between transition-all ${
        isUpdating ? "opacity-70" : "opacity-100"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider truncate">
            {label}
          </span>
          {tooltip && (
            <div className="relative group cursor-help inline-flex items-center">
              <IconInfoCircle
                size={14}
                className="text-muted-foreground/70 hover:text-foreground transition-colors"
              />
              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 hidden group-hover:block z-30 w-48 p-2 rounded-md bg-foreground text-background text-[11px] leading-tight shadow-md">
                {tooltip}
              </div>
            </div>
          )}
        </div>
        <div className={`p-2 rounded-lg ${iconBg} ${iconColor} shrink-0`}>
          <Icon size={18} stroke={1.8} />
        </div>
      </div>

      <div className="mt-3">
        <div className="text-2xl font-bold text-foreground tracking-tight">{value}</div>
        {(subtext || trend) && (
          <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
            {trend && (
              <span
                className={`font-medium ${
                  trend.direction === "up"
                    ? "text-emerald-600 dark:text-emerald-400"
                    : trend.direction === "down"
                      ? "text-amber-600 dark:text-amber-400"
                      : "text-muted-foreground"
                }`}
              >
                {trend.direction === "up" ? "↑ " : trend.direction === "down" ? "↓ " : ""}
                {trend.value}
              </span>
            )}
            {subtext && <span>{subtext}</span>}
          </div>
        )}
      </div>
    </div>
  );
}
