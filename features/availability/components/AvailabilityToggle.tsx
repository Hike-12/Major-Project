"use client";

import React from "react";
import { IconLoader, IconWifi, IconWifiOff } from "@tabler/icons-react";
import { useOwnAvailability } from "../hooks/useOwnAvailability";
import { OnlineStatusPill } from "./MemberStatusBadge";

/**
 * Availability toggle card for the member's own dashboard.
 *
 * Design:
 *  - Reads persisted status from the DB on mount (no assumption of Online).
 *  - Optimistic update with rollback on API error.
 *  - Loading skeleton while fetching; busy state while updating.
 *  - Accessible toggle button with proper ARIA labels.
 */
export function AvailabilityToggle(): React.JSX.Element {
  const { isOnline, isLoading, isUpdating, toggle, updatedAt } = useOwnAvailability();

  if (isLoading) {
    return (
      <div className="rounded-xl border border-border bg-card p-5 shadow-2xs animate-pulse">
        <div className="h-4 w-32 rounded bg-muted mb-3" />
        <div className="h-9 w-full rounded-lg bg-muted" />
      </div>
    );
  }

  const lastUpdated = updatedAt
    ? new Date(updatedAt).toLocaleString(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : null;

  return (
    <div className="rounded-xl border border-border bg-card p-5 shadow-2xs space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
            {isOnline ? (
              <IconWifi
                size={16}
                className="text-emerald-600 dark:text-emerald-400"
                aria-hidden
              />
            ) : (
              <IconWifiOff size={16} className="text-muted-foreground" aria-hidden />
            )}
            Availability Status
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            {isOnline
              ? "You are available for NGO tasks and drive assignments."
              : "You are offline and unavailable for new assignments."}
          </p>
        </div>
        <OnlineStatusPill isOnline={isOnline} />
      </div>

      {/* Toggle Control */}
      <div className="flex items-center gap-3">
        {/* Accessible toggle switch */}
        <button
          type="button"
          role="switch"
          aria-checked={isOnline}
          aria-label={isOnline ? "Go offline" : "Go online"}
          disabled={isUpdating}
          onClick={() => toggle(!isOnline)}
          className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 transition-colors duration-200 ease-in-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60 ${
            isOnline ? "border-emerald-500 bg-emerald-500" : "border-border bg-muted"
          }`}
        >
          <span
            aria-hidden="true"
            className={`pointer-events-none inline-block h-4 w-4 translate-y-[1px] rounded-full bg-white shadow-sm ring-0 transition-transform duration-200 ease-in-out ${
              isOnline ? "translate-x-[21px]" : "translate-x-[1px]"
            }`}
          />
        </button>

        <span className="text-sm font-medium text-foreground">
          {isUpdating ? (
            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
              <IconLoader size={14} className="animate-spin" aria-hidden />
              Updating...
            </span>
          ) : isOnline ? (
            "Online — Click to go Offline"
          ) : (
            "Offline — Click to go Online"
          )}
        </span>
      </div>

      {lastUpdated && (
        <p className="text-[11px] text-muted-foreground border-t border-border/60 pt-3">
          Last updated: {lastUpdated}
        </p>
      )}
    </div>
  );
}
