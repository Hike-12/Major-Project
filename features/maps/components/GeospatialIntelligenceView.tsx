"use client";

import React, { useState } from "react";
import {
  IconMap,
  IconList,
  IconLayoutColumns,
  IconGift,
  IconBuildingCommunity,
  IconUsers,
  IconTruckDelivery,
  IconWorld,
  IconHome2,
} from "@tabler/icons-react";
import { useMapData } from "../hooks/useMapData";
import { MapContainer } from "./MapContainer";
import { MapFilterToolbar } from "./MapFilterToolbar";
import { MapLegend } from "./MapLegend";
import { MapSynchronizedList } from "./MapSynchronizedList";

interface GeospatialIntelligenceViewProps {
  initialCenterLat?: number;
  initialCenterLng?: number;
  contextTitle?: string;
  contextDescription?: string;
}

import { useAuth } from "@/features/auth/hooks/useAuth";
import type { MapEntityType } from "../types/map.types";

export function GeospatialIntelligenceView({
  initialCenterLat,
  initialCenterLng,
  contextTitle = "Geospatial Intelligence Map",
  contextDescription = "Visualize active donations, verified NGOs, beneficiary need, and relief distribution across regions.",
}: GeospatialIntelligenceViewProps): React.JSX.Element {
  const [viewMode, setViewMode] = useState<"split" | "map" | "list">("split");
  const { isPlatformAdmin, isNgoUser } = useAuth();
  const isPrivileged = isPlatformAdmin || isNgoUser;

  const allowedLayers: MapEntityType[] = React.useMemo(
    () =>
      isPrivileged
        ? ["DONATION", "NGO", "BENEFICIARY", "DISTRIBUTION", "DRIVE", "SLUM"]
        : ["NGO", "DRIVE", "SLUM"],
    [isPrivileged],
  );

  const {
    points,
    stats,
    filters,
    selectedPointId,
    mapCenter,
    isLoading,
    isError,
    error,
    setHoveredPointId,
    selectPoint,
    toggleLayer,
    setSearchQuery,
    setCategoryFilter,
    setRadiusKm,
    setSortBy,
    resetFilters,
    refetchPoints,
  } = useMapData({
    centerLat: initialCenterLat,
    centerLng: initialCenterLng,
    selectedLayers: allowedLayers,
  });

  return (
    <div className="space-y-4">
      {/* Header & Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            {contextTitle}
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5 max-w-2xl">
            {contextDescription}
          </p>
        </div>

        {/* View Mode Switcher for Mobile & Desktop */}
        <div className="flex items-center bg-muted/60 p-1 rounded-lg border border-border self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setViewMode("split")}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-all ${
              viewMode === "split"
                ? "bg-card text-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <IconLayoutColumns size={14} />
            <span className="hidden sm:inline">Split View</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode("map")}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-all ${
              viewMode === "map"
                ? "bg-card text-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <IconMap size={14} />
            <span>Map Only</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode("list")}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-all ${
              viewMode === "list"
                ? "bg-card text-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <IconList size={14} />
            <span>List Only</span>
          </button>
        </div>
      </div>

      {/* KPI Stats Ribbon */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {isPrivileged && (
            <>
              <div className="p-2.5 rounded-lg border border-border bg-card shadow-2xs flex items-center gap-2.5">
                <div className="p-1.5 rounded-md bg-emerald-500/10 text-emerald-600">
                  <IconGift size={18} />
                </div>
                <div>
                  <div className="text-base font-bold text-foreground leading-tight">
                    {stats.availableDonationsCount}
                  </div>
                  <div className="text-[10px] uppercase font-semibold text-muted-foreground">
                    Donations
                  </div>
                </div>
              </div>
              <div className="p-2.5 rounded-lg border border-border bg-card shadow-2xs flex items-center gap-2.5">
                <div className="p-1.5 rounded-md bg-amber-500/10 text-amber-600">
                  <IconUsers size={18} />
                </div>
                <div>
                  <div className="text-base font-bold text-foreground leading-tight">
                    {stats.activeBeneficiariesCount}
                  </div>
                  <div className="text-[10px] uppercase font-semibold text-muted-foreground">
                    Beneficiaries
                  </div>
                </div>
              </div>
              <div className="p-2.5 rounded-lg border border-border bg-card shadow-2xs flex items-center gap-2.5">
                <div className="p-1.5 rounded-md bg-purple-500/10 text-purple-600">
                  <IconTruckDelivery size={18} />
                </div>
                <div>
                  <div className="text-base font-bold text-foreground leading-tight">
                    {stats.totalDistributionsCount}
                  </div>
                  <div className="text-[10px] uppercase font-semibold text-muted-foreground">
                    Distributions
                  </div>
                </div>
              </div>
            </>
          )}

          <div className="p-2.5 rounded-lg border border-border bg-card shadow-2xs flex items-center gap-2.5">
            <div className="p-1.5 rounded-md bg-blue-500/10 text-blue-600">
              <IconBuildingCommunity size={18} />
            </div>
            <div>
              <div className="text-base font-bold text-foreground leading-tight">
                {stats.verifiedNgosCount}
              </div>
              <div className="text-[10px] uppercase font-semibold text-muted-foreground">
                Verified NGOs
              </div>
            </div>
          </div>

          <div className="p-2.5 rounded-lg border border-border bg-card shadow-2xs flex items-center gap-2.5 col-span-2 sm:col-span-1">
            <div className="p-1.5 rounded-md bg-teal-500/10 text-teal-600">
              <IconWorld size={18} />
            </div>
            <div>
              <div className="text-base font-bold text-foreground leading-tight">
                {stats.upcomingDrivesCount}
              </div>
              <div className="text-[10px] uppercase font-semibold text-muted-foreground">
                Relief Drives
              </div>
            </div>
          </div>

          <div className="p-2.5 rounded-lg border border-border bg-card shadow-2xs flex items-center gap-2.5 col-span-2 sm:col-span-1">
            <div className="p-1.5 rounded-md bg-rose-500/10 text-rose-600">
              <IconHome2 size={18} />
            </div>
            <div>
              <div className="text-base font-bold text-foreground leading-tight">
                {stats.slumClustersCount}
              </div>
              <div className="text-[10px] uppercase font-semibold text-muted-foreground">
                Slum Clusters
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Filter Toolbar */}
      <MapFilterToolbar
        filters={filters}
        onSearchChange={setSearchQuery}
        onCategoryChange={setCategoryFilter}
        onRadiusChange={setRadiusKm}
        onSortChange={setSortBy}
        onReset={resetFilters}
      />

      {/* Layer Toggles */}
      <MapLegend
        selectedLayers={filters.selectedLayers}
        onToggleLayer={toggleLayer}
        allowedLayers={allowedLayers}
        counts={{
          donations: stats?.availableDonationsCount,
          ngos: stats?.verifiedNgosCount,
          beneficiaries: stats?.activeBeneficiariesCount,
          distributions: stats?.totalDistributionsCount,
          drives: stats?.upcomingDrivesCount,
          slums: stats?.slumClustersCount,
        }}
      />

      {/* Main Split Layout: Map + Synchronized List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start min-h-[500px]">
        {/* Map Container */}
        {(viewMode === "split" || viewMode === "map") && (
          <div
            className={`h-[520px] ${
              viewMode === "map" ? "lg:col-span-12" : "lg:col-span-8"
            }`}
          >
            <MapContainer
              points={points}
              selectedPointId={selectedPointId}
              onSelectPoint={selectPoint}
              mapCenter={mapCenter}
              isLoading={isLoading}
              isError={isError}
              error={error}
              onRetry={() => refetchPoints()}
            />
          </div>
        )}

        {/* Synchronized List */}
        {(viewMode === "split" || viewMode === "list") && (
          <div
            className={`h-[520px] overflow-hidden rounded-xl border border-border bg-card p-3 shadow-xs ${
              viewMode === "list" ? "lg:col-span-12" : "lg:col-span-4"
            }`}
          >
            <MapSynchronizedList
              points={points}
              selectedPointId={selectedPointId}
              onSelectPoint={selectPoint}
              onHoverPoint={setHoveredPointId}
              isLoading={isLoading}
              onResetFilters={resetFilters}
            />
          </div>
        )}
      </div>
    </div>
  );
}
