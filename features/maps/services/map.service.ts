import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { AppError } from "@/lib/errors";
import type {
  MapPoint,
  MapFilterState,
  MapSummaryStats,
  MapEntityType,
} from "../types/map.types";
import {
  calculateDistanceKm,
  fuzzBeneficiaryCoordinates,
  maskBeneficiaryAddress,
} from "../utils/geo.utils";

interface AuthContext {
  userId?: string | null;
  role?: string | null;
  ngoId?: string | null;
  ngoRole?: string | null;
  isPlatformAdmin?: boolean;
}

/**
 * Fetch all authorized map points across donations, ngos, beneficiaries, distributions, and drives.
 */
export async function getAuthorizedMapPoints(
  auth: AuthContext,
  filters: Partial<MapFilterState>,
): Promise<MapPoint[]> {
  const admin = createAdminClient();
  const now = new Date().toISOString();
  const points: MapPoint[] = [];

  const centerLat = filters.centerLat;
  const centerLng = filters.centerLng;
  const radiusKm = filters.radiusKm;
  const allowedLayers: MapEntityType[] = filters.selectedLayers || [
    "DONATION",
    "NGO",
    "BENEFICIARY",
    "DISTRIBUTION",
    "DRIVE",
    "SLUM",
  ];

  // 1. NGOs Layer
  if (allowedLayers.includes("NGO")) {
    const { data: ngos, error: ngoErr } = await admin
      .from("ngos")
      .select(
        "id, name, description, email, phone, address, latitude, longitude, verification_status",
      )
      .eq("verification_status", "VERIFIED")
      .not("latitude", "is", null)
      .not("longitude", "is", null);

    if (ngoErr) throw new AppError("DATABASE_ERROR", ngoErr.message, 500);

    for (const ngo of ngos || []) {
      if (ngo.latitude === null || ngo.longitude === null) continue;
      const distance =
        centerLat !== undefined && centerLng !== undefined
          ? calculateDistanceKm(centerLat, centerLng, ngo.latitude, ngo.longitude)
          : undefined;

      if (
        radiusKm &&
        radiusKm !== "ALL" &&
        distance !== undefined &&
        distance > radiusKm
      ) {
        continue;
      }

      points.push({
        id: `ngo-${ngo.id}`,
        entityType: "NGO",
        title: ngo.name,
        subtitle: "Verified Partner Organization",
        latitude: ngo.latitude,
        longitude: ngo.longitude,
        status: ngo.verification_status,
        distanceKm: distance,
        addressSummary: ngo.address || "Registered Facility",
        metadata: {
          ngoName: ngo.name,
          verificationStatus: ngo.verification_status,
          email: ngo.email,
          phone: ngo.phone,
        },
        actionUrl: `/ngo?tab=overview`,
      });
    }
  }

  // 2. Active Donations Layer
  if (allowedLayers.includes("DONATION")) {
    const { data: donations, error: donErr } = await admin
      .from("donations")
      .select(
        "id, title, donation_type, quantity, unit, donor_type, address, latitude, longitude, available_from, available_until, expiry_at, status",
      )
      .eq("status", "ACTIVE")
      .lte("available_from", now)
      .gt("available_until", now);

    if (donErr) throw new AppError("DATABASE_ERROR", donErr.message, 500);

    for (const d of donations || []) {
      // Skip donations without coordinates — they cannot be placed on the map
      if (d.latitude === null || d.longitude === null) continue;

      const distance =
        centerLat !== undefined && centerLng !== undefined
          ? calculateDistanceKm(centerLat, centerLng, d.latitude, d.longitude)
          : undefined;

      if (
        radiusKm &&
        radiusKm !== "ALL" &&
        distance !== undefined &&
        distance > radiusKm
      ) {
        continue;
      }

      points.push({
        id: `donation-${d.id}`,
        entityType: "DONATION",
        title: d.title,
        subtitle: `${d.quantity} ${d.unit} • ${d.donation_type}`,
        latitude: d.latitude,
        longitude: d.longitude,
        category: d.donation_type,
        status: d.status,
        distanceKm: distance,
        addressSummary: d.address ?? "Location not specified",
        metadata: {
          quantity: Number(d.quantity),
          unit: d.unit,
          donorType: d.donor_type,
          availableFrom: d.available_from,
          availableUntil: d.available_until,
          expiryAt: d.expiry_at,
        },
        actionUrl: auth.ngoId ? `/ngo?tab=donations` : `/dashboard/donations`,
      });
    }
  }

  // 3. Beneficiaries Layer (Strict Privacy & Access Control)
  // Only accessible to Platform Admins or Verified NGO members for their own NGO
  if (allowedLayers.includes("BENEFICIARY") && (auth.isPlatformAdmin || auth.ngoId)) {
    let query = admin
      .from("beneficiaries")
      .select(
        "id, ngo_id, full_name, city, state, country, latitude, longitude, household_size, status",
      )
      .eq("status", "ACTIVE")
      .not("latitude", "is", null)
      .not("longitude", "is", null);

    if (!auth.isPlatformAdmin && auth.ngoId) {
      query = query.eq("ngo_id", auth.ngoId);
    }

    const { data: beneficiaries, error: benErr } = await query;
    if (benErr) throw new AppError("DATABASE_ERROR", benErr.message, 500);

    for (const b of beneficiaries || []) {
      if (b.latitude === null || b.longitude === null) continue;

      // Apply privacy preservation: fuzzy approximate location and masked address
      const fuzzed = fuzzBeneficiaryCoordinates(b.latitude, b.longitude, b.id);
      const maskedAddress = maskBeneficiaryAddress(b.city, b.state, b.country);

      const distance =
        centerLat !== undefined && centerLng !== undefined
          ? calculateDistanceKm(centerLat, centerLng, fuzzed.latitude, fuzzed.longitude)
          : undefined;

      if (
        radiusKm &&
        radiusKm !== "ALL" &&
        distance !== undefined &&
        distance > radiusKm
      ) {
        continue;
      }

      points.push({
        id: `beneficiary-${b.id}`,
        entityType: "BENEFICIARY",
        title: b.full_name,
        subtitle: `Household of ${b.household_size} • Needs Assistance`,
        latitude: fuzzed.latitude,
        longitude: fuzzed.longitude,
        isApproximateLocation: true,
        status: b.status,
        distanceKm: distance,
        addressSummary: maskedAddress,
        metadata: {
          householdSize: b.household_size,
          city: b.city,
          state: b.state,
        },
        actionUrl: `/ngo?tab=beneficiaries`,
      });
    }
  }

  // 4. Resource Distributions Layer
  if (allowedLayers.includes("DISTRIBUTION") && (auth.isPlatformAdmin || auth.ngoId)) {
    const query = admin
      .from("resource_distributions")
      .select(
        `
        id,
        quantity,
        distributed_at,
        ngo_resources (
          category,
          unit,
          ngo_id,
          ngos (name, latitude, longitude)
        )
      `,
      )
      .order("distributed_at", { ascending: false })
      .limit(50);

    const { data: distributions, error: distErr } = await query;
    if (distErr) throw new AppError("DATABASE_ERROR", distErr.message, 500);

    for (const dist of distributions || []) {
      const resource = Array.isArray(dist.ngo_resources)
        ? dist.ngo_resources[0]
        : dist.ngo_resources;
      if (!resource) continue;

      // Filter by NGO if not platform admin
      if (!auth.isPlatformAdmin && auth.ngoId && resource.ngo_id !== auth.ngoId) {
        continue;
      }

      const ngo = Array.isArray(resource.ngos) ? resource.ngos[0] : resource.ngos;
      if (!ngo || ngo.latitude === null || ngo.longitude === null) continue;

      const distance =
        centerLat !== undefined && centerLng !== undefined
          ? calculateDistanceKm(centerLat, centerLng, ngo.latitude, ngo.longitude)
          : undefined;

      if (
        radiusKm &&
        radiusKm !== "ALL" &&
        distance !== undefined &&
        distance > radiusKm
      ) {
        continue;
      }

      points.push({
        id: `distribution-${dist.id}`,
        entityType: "DISTRIBUTION",
        title: `Relief Distribution: ${dist.quantity} ${resource.unit} ${resource.category}`,
        subtitle: `Coordinated by ${ngo.name}`,
        latitude: ngo.latitude,
        longitude: ngo.longitude,
        category: resource.category,
        distanceKm: distance,
        addressSummary: `Distributed via ${ngo.name}`,
        metadata: {
          quantity: Number(dist.quantity),
          unit: resource.unit,
          resourceName: resource.category,
          distributingNgoName: ngo.name,
          distributedAt: dist.distributed_at,
        },
        actionUrl: `/ngo?tab=donations`,
      });
    }
  }

  // 5. Drives Layer
  if (allowedLayers.includes("DRIVE")) {
    const { data: drives, error: driveErr } = await admin
      .from("drives")
      .select(
        "id, title, category, address, latitude, longitude, event_date, start_time, end_time, max_volunteers, status",
      )
      .eq("status", "PUBLISHED")
      .gte("event_date", now.split("T")[0]);

    if (driveErr) throw new AppError("DATABASE_ERROR", driveErr.message, 500);

    for (const drive of drives || []) {
      // Skip drives without coordinates — they cannot be placed on the map
      if (drive.latitude === null || drive.longitude === null) continue;

      const distance =
        centerLat !== undefined && centerLng !== undefined
          ? calculateDistanceKm(centerLat, centerLng, drive.latitude, drive.longitude)
          : undefined;

      if (
        radiusKm &&
        radiusKm !== "ALL" &&
        distance !== undefined &&
        distance > radiusKm
      ) {
        continue;
      }

      points.push({
        id: `drive-${drive.id}`,
        entityType: "DRIVE",
        title: drive.title,
        subtitle: `${drive.category} • ${drive.event_date}`,
        latitude: drive.latitude,
        longitude: drive.longitude,
        category: drive.category,
        status: drive.status,
        distanceKm: distance,
        addressSummary: drive.address ?? "Location not specified",
        metadata: {
          driveDate: drive.event_date,
          driveCategory: drive.category,
          maxVolunteers: drive.max_volunteers,
        },
        actionUrl: `/drives/${drive.id}`,
      });
    }
  }

  // 6. Slum Clusters Layer (Public)
  if (allowedLayers.includes("SLUM")) {
    const { data: slums, error: slumErr } = await admin
      .from("slum_clusters")
      .select(
        "id, cluster_id, slum_name, ward, village_division, taluka, shape_area_sq_m, latitude, longitude, estimated_population, estimated_male_pop, estimated_female_pop, estimated_sex_ratio, population_warning, geometry, geometry_match_status",
      )
      .eq("data_status", "ACTIVE")
      .not("latitude", "is", null)
      .not("longitude", "is", null);

    if (slumErr) throw new AppError("DATABASE_ERROR", slumErr.message, 500);

    for (const slum of slums || []) {
      if (slum.latitude === null || slum.longitude === null) continue;

      const distance =
        centerLat !== undefined && centerLng !== undefined
          ? calculateDistanceKm(centerLat, centerLng, slum.latitude, slum.longitude)
          : undefined;

      if (
        radiusKm &&
        radiusKm !== "ALL" &&
        distance !== undefined &&
        distance > radiusKm
      ) {
        continue;
      }

      const title = slum.slum_name || `Slum Cluster ${slum.cluster_id}`;
      let subtitle = `Ward: ${slum.ward}`;
      if (slum.estimated_population) {
        subtitle += ` • Est. Pop: ${slum.estimated_population.toLocaleString()}`;
      }

      points.push({
        id: `slum-${slum.id}`,
        entityType: "SLUM",
        title: title,
        subtitle: subtitle,
        latitude: slum.latitude,
        longitude: slum.longitude,
        category: "SLUM",
        status: "ACTIVE",
        distanceKm: distance,
        addressSummary: `${slum.village_division || "Unknown Village"}, ${slum.taluka || "Unknown Taluka"}`,
        metadata: {
          clusterId: slum.cluster_id,
          ward: slum.ward,
          village: slum.village_division || undefined,
          taluka: slum.taluka || undefined,
          areaSqM: slum.shape_area_sq_m || undefined,
          estimatedPopulation: slum.estimated_population || undefined,
          estimatedMalePopulation: slum.estimated_male_pop || undefined,
          estimatedFemalePopulation: slum.estimated_female_pop || undefined,
          estimatedSexRatio: slum.estimated_sex_ratio || undefined,
          populationWarning: slum.population_warning || undefined,
          geometry: (slum.geometry as Record<string, unknown>) || undefined,
          geometryMatchStatus: slum.geometry_match_status || undefined,
        },
      });
    }
  }

  // Apply Search Query Filter if supplied
  let filtered = points;
  if (filters.searchQuery && filters.searchQuery.trim().length > 0) {
    const q = filters.searchQuery.trim().toLowerCase();
    filtered = filtered.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        (p.subtitle && p.subtitle.toLowerCase().includes(q)) ||
        p.addressSummary.toLowerCase().includes(q) ||
        (p.category && p.category.toLowerCase().includes(q)),
    );
  }

  // Apply Category Filter if supplied
  if (filters.categoryFilter && filters.categoryFilter !== "ALL") {
    filtered = filtered.filter((p) => p.category === filters.categoryFilter);
  }

  // Apply Sorting
  if (filters.sortBy === "distance") {
    filtered.sort((a, b) => (a.distanceKm ?? 99999) - (b.distanceKm ?? 99999));
  } else if (filters.sortBy === "title") {
    filtered.sort((a, b) => a.title.localeCompare(b.title));
  }

  return filtered;
}

/**
 * Get aggregated summary metrics for the map view.
 */
export async function getMapSummaryStats(auth: AuthContext): Promise<MapSummaryStats> {
  const admin = createAdminClient();
  const now = new Date().toISOString();

  const [donRes, ngoRes, benRes, distRes, driveRes, slumRes] = await Promise.all([
    admin
      .from("donations")
      .select("id", { count: "exact", head: true })
      .eq("status", "ACTIVE")
      .lte("available_from", now)
      .gt("available_until", now),
    admin
      .from("ngos")
      .select("id", { count: "exact", head: true })
      .eq("verification_status", "VERIFIED"),
    auth.isPlatformAdmin || auth.ngoId
      ? (() => {
          const q = admin
            .from("beneficiaries")
            .select("id", { count: "exact", head: true })
            .eq("status", "ACTIVE");
          return auth.isPlatformAdmin ? q : q.eq("ngo_id", auth.ngoId!);
        })()
      : Promise.resolve({ count: 0 }),
    auth.isPlatformAdmin || auth.ngoId
      ? admin.from("resource_distributions").select("id", { count: "exact", head: true })
      : Promise.resolve({ count: 0 }),
    admin
      .from("drives")
      .select("id", { count: "exact", head: true })
      .eq("status", "PUBLISHED")
      .gte("event_date", now.split("T")[0]),
    admin
      .from("slum_clusters")
      .select("id", { count: "exact", head: true })
      .eq("data_status", "ACTIVE"),
  ]);

  return {
    availableDonationsCount: donRes.count || 0,
    verifiedNgosCount: ngoRes.count || 0,
    activeBeneficiariesCount: benRes.count || 0,
    totalDistributionsCount: distRes.count || 0,
    upcomingDrivesCount: driveRes.count || 0,
    slumClustersCount: slumRes.count || 0,
  };
}
