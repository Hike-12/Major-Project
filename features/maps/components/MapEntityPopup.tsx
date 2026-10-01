"use client";

import React from "react";
import Link from "next/link";
import {
  IconMapPin,
  IconEye,
  IconShieldLock,
  IconClock,
  IconPackage,
  IconUser,
  IconBuildingCommunity,
  IconIdBadge2,
  IconChartPie,
} from "@tabler/icons-react";
import type { MapPoint } from "../types/map.types";
import { formatDistance } from "../utils/geo.utils";
import { getEntityConfig } from "../utils/marker.utils";

interface MapEntityPopupProps {
  point: MapPoint;
  onClose?: () => void;
}

export function MapEntityPopup({ point }: MapEntityPopupProps): React.JSX.Element {
  const config = getEntityConfig(point.entityType);

  return (
    <div className="w-72 sm:w-80 p-4 space-y-3 font-sans text-foreground">
      {/* Header Badge */}
      <div className="flex items-center justify-between gap-2 border-b border-border/60 pb-2.5">
        <div className="flex items-center gap-1.5">
          <span
            className="w-2.5 h-2.5 rounded-full shrink-0"
            style={{ backgroundColor: config.bg }}
          />
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {config.label}
          </span>
        </div>
        {point.distanceKm !== undefined && (
          <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-muted text-foreground">
            {formatDistance(point.distanceKm)}
          </span>
        )}
      </div>

      {/* Main Info */}
      <div className="space-y-1">
        <h4 className="text-sm font-bold text-foreground leading-snug">{point.title}</h4>
        {point.subtitle && (
          <p className="text-xs text-muted-foreground leading-normal">{point.subtitle}</p>
        )}
      </div>

      {/* Approximate Location Warning for Beneficiaries */}
      {point.isApproximateLocation && (
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-amber-500/10 border border-amber-500/20 text-amber-700 text-[11px]">
          <IconShieldLock size={14} className="shrink-0 text-amber-600" />
          <span>Neighborhood area (Privacy Protected)</span>
        </div>
      )}

      {/* Metadata Attributes */}
      <div className="space-y-1.5 text-xs text-muted-foreground bg-muted/30 p-2.5 rounded-md border border-border/40">
        <div className="flex items-start gap-1.5">
          <IconMapPin size={14} className="shrink-0 mt-0.5 text-muted-foreground" />
          <span className="line-clamp-2 leading-tight">{point.addressSummary}</span>
        </div>

        {point.metadata.quantity !== undefined && point.metadata.unit && (
          <div className="flex items-center gap-1.5 text-foreground font-medium">
            <IconPackage size={14} className="shrink-0 text-primary" />
            <span>
              Available: {point.metadata.quantity} {point.metadata.unit}
            </span>
          </div>
        )}

        {point.metadata.householdSize !== undefined && (
          <div className="flex items-center gap-1.5 text-foreground font-medium">
            <IconUser size={14} className="shrink-0 text-amber-600" />
            <span>Household Size: {point.metadata.householdSize} members</span>
          </div>
        )}

        {point.metadata.distributingNgoName && (
          <div className="flex items-center gap-1.5">
            <IconBuildingCommunity size={14} className="shrink-0 text-primary" />
            <span>By: {point.metadata.distributingNgoName}</span>
          </div>
        )}

        {point.metadata.availableUntil && (
          <div className="flex items-center gap-1.5 text-[11px]">
            <IconClock size={13} className="shrink-0" />
            <span>
              Until: {new Date(point.metadata.availableUntil).toLocaleDateString()}
            </span>
          </div>
        )}

        {/* Slum-specific Metadata */}
        {point.metadata.clusterId && (
          <div className="flex items-center gap-1.5 text-foreground font-medium">
            <IconIdBadge2 size={14} className="shrink-0 text-rose-600" />
            <span>Cluster ID: {point.metadata.clusterId}</span>
          </div>
        )}

        {point.metadata.estimatedPopulation && (
          <div className="space-y-1.5 mt-1 pt-1 border-t border-border/40">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-foreground">Est. Population:</span>
              <span className="font-bold text-foreground">
                {point.metadata.estimatedPopulation.toLocaleString()}
              </span>
            </div>

            {point.metadata.areaSqM && (
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-medium text-muted-foreground">Area:</span>
                <span>{(point.metadata.areaSqM / 10000).toFixed(2)} hectares</span>
              </div>
            )}

            {(point.metadata.estimatedMalePopulation ||
              point.metadata.estimatedFemalePopulation ||
              point.metadata.estimatedSexRatio) && (
              <div className="flex items-center gap-3 text-[10px] text-muted-foreground">
                {point.metadata.estimatedMalePopulation && (
                  <div className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-blue-400" />
                    <span>
                      M: {point.metadata.estimatedMalePopulation.toLocaleString()}
                    </span>
                  </div>
                )}
                {point.metadata.estimatedFemalePopulation && (
                  <div className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-pink-400" />
                    <span>
                      F: {point.metadata.estimatedFemalePopulation.toLocaleString()}
                    </span>
                  </div>
                )}
                {point.metadata.estimatedSexRatio && (
                  <div className="flex items-center gap-1 border-l border-border/50 pl-2 ml-1">
                    <span>Ratio: {point.metadata.estimatedSexRatio}/1000</span>
                  </div>
                )}
              </div>
            )}

            {point.metadata.populationWarning && (
              <div className="flex items-start gap-1 mt-1 text-[9px] text-amber-600/90 leading-tight">
                <IconChartPie size={11} className="shrink-0 mt-0.5" />
                <span className="italic">{point.metadata.populationWarning}</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Action Link */}
      {point.actionUrl && (
        <div className="pt-1">
          <Link
            href={point.actionUrl}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-colors shadow-2xs"
          >
            <IconEye size={14} />
            <span>View in Workspace</span>
          </Link>
        </div>
      )}
    </div>
  );
}
