"use client";

import { useState, useCallback, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import type {
  MapPoint,
  MapFilterState,
  MapSummaryStats,
  MapEntityType,
} from "../types/map.types";

export const mapQueryKeys = {
  all: ["map"] as const,
  points: (filters: Partial<MapFilterState>) =>
    [...mapQueryKeys.all, "points", filters] as const,
  stats: () => [...mapQueryKeys.all, "stats"] as const,
};

const DEFAULT_FILTERS: MapFilterState = {
  selectedLayers: ["DONATION", "NGO", "BENEFICIARY", "DISTRIBUTION", "DRIVE", "SLUM"],
  searchQuery: "",
  categoryFilter: "ALL",
  radiusKm: "ALL",
  sortBy: "distance",
};

export function useMapData(initialFilters?: Partial<MapFilterState>) {
  const [filters, setFilters] = useState<MapFilterState>({
    ...DEFAULT_FILTERS,
    ...initialFilters,
  });

  const [selectedPointId, setSelectedPointId] = useState<string | null>(null);
  const [hoveredPointId, setHoveredPointId] = useState<string | null>(null);
  const [mapCenter, setMapCenter] = useState<{
    latitude: number;
    longitude: number;
    zoom: number;
  }>({
    latitude: 12.9716, // Default: Bangalore/general city center
    longitude: 77.5946,
    zoom: 12,
  });

  // Fetch Map Points
  const {
    data: points = [],
    isLoading: isPointsLoading,
    isError: isPointsError,
    error: pointsError,
    refetch: refetchPoints,
  } = useQuery({
    queryKey: mapQueryKeys.points(filters),
    queryFn: async (): Promise<MapPoint[]> => {
      const params = new URLSearchParams();
      if (filters.selectedLayers.length > 0) {
        params.set("layers", filters.selectedLayers.join(","));
      }
      if (filters.searchQuery.trim()) {
        params.set("search", filters.searchQuery.trim());
      }
      if (filters.categoryFilter && filters.categoryFilter !== "ALL") {
        params.set("category", filters.categoryFilter);
      }
      if (filters.radiusKm !== "ALL") {
        params.set("radiusKm", String(filters.radiusKm));
      }
      if (filters.centerLat !== undefined && filters.centerLng !== undefined) {
        params.set("lat", String(filters.centerLat));
        params.set("lng", String(filters.centerLng));
      }
      params.set("sortBy", filters.sortBy);

      const res = await fetch(`/api/map/points?${params.toString()}`);
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message || "Failed to fetch map points.");
      }
      return (json.data as MapPoint[]) || [];
    },
    staleTime: 1000 * 60 * 2, // 2 minutes
  });

  // Fetch Summary Stats
  const { data: stats } = useQuery({
    queryKey: mapQueryKeys.stats(),
    queryFn: async (): Promise<MapSummaryStats> => {
      const res = await fetch("/api/map/stats");
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message || "Failed to fetch map statistics.");
      }
      return json.data as MapSummaryStats;
    },
    staleTime: 1000 * 60 * 5,
  });

  // Synchronized selected point
  const selectedPoint = useMemo(
    () => points.find((p) => p.id === selectedPointId) || null,
    [points, selectedPointId],
  );

  const toggleLayer = useCallback((layer: MapEntityType) => {
    setFilters((prev) => {
      const exists = prev.selectedLayers.includes(layer);
      const updated = exists
        ? prev.selectedLayers.filter((l) => l !== layer)
        : [...prev.selectedLayers, layer];
      return { ...prev, selectedLayers: updated };
    });
  }, []);

  const setSearchQuery = useCallback((query: string) => {
    setFilters((prev) => ({ ...prev, searchQuery: query }));
  }, []);

  const setCategoryFilter = useCallback((category: string) => {
    setFilters((prev) => ({ ...prev, categoryFilter: category }));
  }, []);

  const setRadiusKm = useCallback((radius: number | "ALL") => {
    setFilters((prev) => ({ ...prev, radiusKm: radius }));
  }, []);

  const setSortBy = useCallback((sortBy: "distance" | "recent" | "title") => {
    setFilters((prev) => ({ ...prev, sortBy }));
  }, []);

  const selectPoint = useCallback((point: MapPoint | null) => {
    if (point) {
      setSelectedPointId(point.id);
      setMapCenter({
        latitude: point.latitude,
        longitude: point.longitude,
        zoom: 15,
      });
    } else {
      setSelectedPointId(null);
    }
  }, []);

  const resetFilters = useCallback(() => {
    setFilters({ ...DEFAULT_FILTERS, ...initialFilters });
    setSelectedPointId(null);
  }, [initialFilters]);

  return {
    points,
    stats,
    filters,
    selectedPoint,
    selectedPointId,
    hoveredPointId,
    mapCenter,
    isLoading: isPointsLoading,
    isError: isPointsError,
    error: pointsError,
    setHoveredPointId,
    selectPoint,
    toggleLayer,
    setSearchQuery,
    setCategoryFilter,
    setRadiusKm,
    setSortBy,
    setMapCenter,
    resetFilters,
    refetchPoints,
  };
}
