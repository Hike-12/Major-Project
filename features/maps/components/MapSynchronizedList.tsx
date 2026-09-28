"use client";

import React from "react";
import { IconMapPin, IconShieldLock, IconInbox } from "@tabler/icons-react";
import type { MapPoint } from "../types/map.types";
import { formatDistance } from "../utils/geo.utils";
import { getEntityConfig } from "../utils/marker.utils";

interface MapSynchronizedListProps {
  points: MapPoint[];
  selectedPointId: string | null;
  onSelectPoint: (point: MapPoint) => void;
  onHoverPoint?: (id: string | null) => void;
  isLoading?: boolean;
  onResetFilters?: () => void;
}

export function MapSynchronizedList({
  points,
  selectedPointId,
  onSelectPoint,
  onHoverPoint,
  isLoading = false,
  onResetFilters,
}: MapSynchronizedListProps): React.JSX.Element {
  if (isLoading) {
    return (
      <div className="space-y-3 p-3">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="p-3.5 rounded-lg border border-border bg-card space-y-2.5 animate-pulse"
          >
            <div className="h-4 w-1/3 bg-muted rounded" />
            <div className="h-3 w-3/4 bg-muted rounded" />
            <div className="h-3 w-1/2 bg-muted rounded" />
          </div>
        ))}
      </div>
    );
  }

  if (points.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-8 text-center bg-card rounded-lg border border-border">
        <IconInbox className="h-10 w-10 text-muted-foreground stroke-1 mb-2" />
        <h4 className="text-sm font-semibold text-foreground">No records found</h4>
        <p className="text-xs text-muted-foreground mt-1 max-w-xs">
          No donations, partner organizations, or relief activity matched your search or
          radius criteria.
        </p>
        {onResetFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="mt-3.5 px-3 py-1.5 rounded-md bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-colors"
          >
            Reset Filters
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-2.5 overflow-y-auto max-h-[calc(100vh-280px)] pr-1">
      <div className="text-[11px] font-semibold text-muted-foreground px-1 uppercase tracking-wider flex items-center justify-between">
        <span>Matching Locations ({points.length})</span>
        <span className="text-[10px] font-normal text-muted-foreground">
          Select to focus map
        </span>
      </div>

      {points.map((point) => {
        const isSelected = selectedPointId === point.id;
        const config = getEntityConfig(point.entityType);

        return (
          <div
            key={point.id}
            onClick={() => onSelectPoint(point)}
            onMouseEnter={() => onHoverPoint?.(point.id)}
            onMouseLeave={() => onHoverPoint?.(null)}
            className={`p-3.5 rounded-lg border transition-all cursor-pointer text-left ${
              isSelected
                ? "bg-primary/5 border-primary shadow-xs ring-1 ring-primary/30"
                : "bg-card border-border hover:border-primary/40 hover:bg-muted/30"
            }`}
          >
            {/* Header: Type Badge & Distance */}
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span
                className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full text-white"
                style={{ backgroundColor: config.bg }}
              >
                {config.label}
              </span>
              {point.distanceKm !== undefined && (
                <span className="text-[11px] font-medium text-muted-foreground">
                  {formatDistance(point.distanceKm)}
                </span>
              )}
            </div>

            {/* Title & Subtitle */}
            <h5 className="text-xs font-bold text-foreground line-clamp-1">
              {point.title}
            </h5>
            {point.subtitle && (
              <p className="text-[11px] text-muted-foreground line-clamp-1 mt-0.5">
                {point.subtitle}
              </p>
            )}

            {/* Address Summary & Privacy Warning */}
            <div className="mt-2 pt-2 border-t border-border/40 flex items-center justify-between text-[11px] text-muted-foreground gap-2">
              <div className="flex items-center gap-1 truncate">
                <IconMapPin size={12} className="shrink-0 text-muted-foreground" />
                <span className="truncate">{point.addressSummary}</span>
              </div>

              {point.isApproximateLocation && (
                <span
                  className="shrink-0 inline-flex items-center gap-0.5 text-[10px] font-medium text-amber-700 bg-amber-50 px-1.5 py-0.2 rounded border border-amber-200"
                  title="Exact location hidden for privacy"
                >
                  <IconShieldLock size={11} />
                  <span>Area</span>
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
