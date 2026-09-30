/**
 * Maps & Geospatial Intelligence Layer Types.
 */

export type MapEntityType =
  "DONATION" | "NGO" | "BENEFICIARY" | "DISTRIBUTION" | "DRIVE" | "SLUM";

export type DonationCategory =
  | "FOOD"
  | "CLOTHES"
  | "MEDICINES"
  | "BOOKS"
  | "ELECTRONICS"
  | "HOUSEHOLD_ITEMS"
  | "OTHER";

export interface GeoCoordinate {
  latitude: number;
  longitude: number;
}

export interface MapPoint {
  id: string;
  entityType: MapEntityType;
  title: string;
  subtitle?: string;
  latitude: number;
  longitude: number;
  isApproximateLocation?: boolean;
  category?: string;
  status?: string;
  distanceKm?: number;
  addressSummary: string;
  metadata: {
    // Donations
    quantity?: number;
    unit?: string;
    donorType?: string;
    availableFrom?: string;
    availableUntil?: string;
    expiryAt?: string | null;
    // NGOs
    ngoName?: string;
    verificationStatus?: string;
    email?: string | null;
    phone?: string | null;
    // Beneficiaries (Privacy-Preserved)
    householdSize?: number;
    city?: string | null;
    state?: string | null;
    assistanceCount?: number;
    lastAssistanceCategory?: string | null;
    // Distributions
    distributedAt?: string;
    resourceName?: string;
    distributingNgoName?: string;
    // Drives
    driveDate?: string;
    driveCategory?: string;
    maxVolunteers?: number;
    registeredVolunteers?: number;
    // Slum Clusters
    clusterId?: string;
    ward?: string;
    village?: string;
    taluka?: string;
    areaSqM?: number;
    estimatedPopulation?: number;
    estimatedMalePopulation?: number;
    estimatedFemalePopulation?: number;
    estimatedSexRatio?: number;
    populationWarning?: string;
    geometry?: Record<string, unknown>;
    geometryMatchStatus?: string;
  };
  actionUrl?: string;
}

export interface MapFilterState {
  selectedLayers: MapEntityType[];
  searchQuery: string;
  categoryFilter: string; // 'ALL' or specific category
  radiusKm: number | "ALL";
  centerLat?: number;
  centerLng?: number;
  sortBy: "distance" | "recent" | "title";
}

export interface MapSummaryStats {
  availableDonationsCount: number;
  verifiedNgosCount: number;
  activeBeneficiariesCount: number;
  totalDistributionsCount: number;
  upcomingDrivesCount: number;
  slumClustersCount: number;
}

export interface MapClusterPoint {
  id: string;
  latitude: number;
  longitude: number;
  count: number;
  points: MapPoint[];
}
