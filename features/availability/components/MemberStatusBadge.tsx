"use client";

import React from "react";
import type { WorkingStatus } from "../types/availability.types";

interface MemberStatusBadgeProps {
  isOnline: boolean;
  workingStatus?: WorkingStatus;
  /** When true, renders a compact dot-only indicator. */
  compact?: boolean;
}

const STATUS_CONFIG: Record<
  WorkingStatus,
  { label: string; dotClass: string; badgeClass: string }
> = {
  AVAILABLE: {
    label: "Available",
    dotClass: "bg-emerald-500",
    badgeClass:
      "bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800",
  },
  ASSIGNED: {
    label: "Assigned",
    dotClass: "bg-amber-500",
    badgeClass:
      "bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-800",
  },
  WORKING: {
    label: "Working",
    dotClass: "bg-blue-500",
    badgeClass:
      "bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-900/30 dark:text-blue-400 dark:border-blue-800",
  },
  OFFLINE: {
    label: "Offline",
    dotClass: "bg-muted-foreground/50",
    badgeClass: "bg-muted text-muted-foreground border border-border",
  },
};

/**
 * Displays a member's derived working status as a labelled badge or compact dot.
 */
export function MemberStatusBadge({
  isOnline,
  workingStatus,
  compact = false,
}: MemberStatusBadgeProps): React.JSX.Element {
  const status: WorkingStatus = workingStatus ?? (isOnline ? "AVAILABLE" : "OFFLINE");
  const config = STATUS_CONFIG[status];

  if (compact) {
    return (
      <span
        className={`inline-block h-2.5 w-2.5 rounded-full ${config.dotClass}`}
        title={config.label}
        aria-label={config.label}
      />
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${config.badgeClass}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${config.dotClass}`} aria-hidden />
      {config.label}
    </span>
  );
}

/** Simple Online / Offline pill for compact header areas. */
export function OnlineStatusPill({ isOnline }: { isOnline: boolean }): React.JSX.Element {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
        isOnline
          ? "bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400"
          : "bg-muted text-muted-foreground border border-border"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          isOnline ? "bg-emerald-500 animate-pulse" : "bg-muted-foreground/50"
        }`}
        aria-hidden
      />
      {isOnline ? "Online" : "Offline"}
    </span>
  );
}
