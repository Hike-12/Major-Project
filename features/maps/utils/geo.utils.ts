import type { MapPoint, MapClusterPoint } from "../types/map.types";

/**
 * Calculates great-circle distance between two coordinate pairs in km.
 * Matches SQL Haversine formula exactly.
 */
export function calculateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const earthRadiusKm = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return parseFloat((earthRadiusKm * c).toFixed(2));
}

/**
 * Deterministic string hash for stable coordinate fuzzing.
 */
function hashString(str: string): number {
  let hash = 5381;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 33) ^ str.charCodeAt(i);
  }
  return Math.abs(hash);
}

/**
 * Privacy-preserving coordinate approximation for beneficiaries.
 * Obscures exact residential pin by offsetting within a ~1 km radius neighborhood box
 * deterministically so the pin remains stable across reloads while hiding exact doorstep location.
 */
export function fuzzBeneficiaryCoordinates(
  latitude: number,
  longitude: number,
  beneficiaryId: string,
): { latitude: number; longitude: number; isApproximateLocation: true } {
  const hash = hashString(beneficiaryId);
  // ~0.008 to 0.012 deg offset (~800m - 1.2km)
  const latOffset = ((hash % 1000) / 1000 - 0.5) * 0.016;
  const lngOffset = (((hash >> 8) % 1000) / 1000 - 0.5) * 0.016;

  return {
    latitude: parseFloat((latitude + latOffset).toFixed(3)),
    longitude: parseFloat((longitude + lngOffset).toFixed(3)),
    isApproximateLocation: true,
  };
}

/**
 * Strips exact street / house / apartment address strings for beneficiaries,
 * returning only the general neighborhood, city, and state area.
 */
export function maskBeneficiaryAddress(
  city?: string | null,
  state?: string | null,
  country?: string | null,
): string {
  const parts = [city, state, country].filter(
    (item): item is string => typeof item === "string" && item.trim().length > 0,
  );
  if (parts.length === 0) {
    return "Protected Area (General Vicinity)";
  }
  return `Area: ${parts.join(", ")} (Approximate Vicinity)`;
}

/**
 * Format distance in a human-friendly string.
 */
export function formatDistance(distanceKm?: number): string {
  if (typeof distanceKm !== "number" || isNaN(distanceKm)) {
    return "Distance unknown";
  }
  if (distanceKm < 1) {
    return `${Math.round(distanceKm * 1000)} m away`;
  }
  return `${distanceKm.toFixed(1)} km away`;
}

/**
 * Lightweight grid-based spatial clustering for dense map points.
 */
export function clusterMapPoints(
  points: MapPoint[],
  clusterRadiusKm = 0.8,
): { clustered: MapClusterPoint[]; singles: MapPoint[] } {
  const visited = new Set<string>();
  const clustered: MapClusterPoint[] = [];
  const singles: MapPoint[] = [];

  for (let i = 0; i < points.length; i++) {
    const point = points[i];
    if (visited.has(point.id)) continue;

    const group: MapPoint[] = [point];
    visited.add(point.id);

    for (let j = i + 1; j < points.length; j++) {
      const other = points[j];
      if (visited.has(other.id)) continue;

      const dist = calculateDistanceKm(
        point.latitude,
        point.longitude,
        other.latitude,
        other.longitude,
      );

      if (dist <= clusterRadiusKm) {
        group.push(other);
        visited.add(other.id);
      }
    }

    if (group.length > 1) {
      // Calculate cluster centroid
      const avgLat = group.reduce((acc, p) => acc + p.latitude, 0) / group.length;
      const avgLng = group.reduce((acc, p) => acc + p.longitude, 0) / group.length;

      clustered.push({
        id: `cluster-${point.id}-${group.length}`,
        latitude: parseFloat(avgLat.toFixed(4)),
        longitude: parseFloat(avgLng.toFixed(4)),
        count: group.length,
        points: group,
      });
    } else {
      singles.push(point);
    }
  }

  return { clustered, singles };
}
