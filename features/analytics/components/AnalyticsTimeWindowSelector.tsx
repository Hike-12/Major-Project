"use client";

import React from "react";
import type { AnalyticsTimeWindow } from "../types/analytics.types";

export interface AnalyticsTimeWindowSelectorProps {
  value: AnalyticsTimeWindow;
  onChange: (window: AnalyticsTimeWindow) => void;
  disabled?: boolean;
}

const WINDOW_OPTIONS: { id: AnalyticsTimeWindow; label: string }[] = [
  { id: "7d", label: "7 Days" },
  { id: "30d", label: "30 Days" },
  { id: "90d", label: "90 Days" },
  { id: "all", label: "All Time" },
];

export function AnalyticsTimeWindowSelector({
  value,
  onChange,
  disabled = false,
}: AnalyticsTimeWindowSelectorProps): React.JSX.Element {
  return (
    <div className="inline-flex items-center p-1 bg-muted/60 rounded-lg border border-border">
      {WINDOW_OPTIONS.map((opt) => {
        const isActive = value === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            disabled={disabled}
            onClick={() => onChange(opt.id)}
            className={`px-3 py-1 text-xs font-semibold rounded-md transition-all ${
              isActive
                ? "bg-card text-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground"
            } ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
