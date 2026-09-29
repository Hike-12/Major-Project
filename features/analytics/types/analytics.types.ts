/**
 * Strict TypeScript contracts for ResourceBridge Analytics Layer.
 */

export type AnalyticsTimeWindow = "7d" | "30d" | "90d" | "all";

export interface CategoryVolumeItem {
  category: string;
  unit: string;
  totalQuantity: number;
  allocatedQuantity: number;
  remainingQuantity: number;
  resourceCount: number;
  status?: string;
}

export interface DistributionCategoryItem {
  category: string;
  unit: string;
  distributedQuantity: number;
  distributionCount: number;
}

export interface PlatformDonationMetrics {
  total: number;
  inWindow: number;
  active: number;
  claimed: number;
  received: number;
  expired: number;
  cancelled: number;
  claimRate: number; // percentage
  receiptConversion: number; // percentage
  expirationRate: number; // percentage
  avgClaimLatencyHours: number;
  avgReceiptTurnaroundHours: number;
}

export interface PlatformInventoryMetrics {
  totalResourcesCount: number;
  totalDistributionsCount: number;
  allocationRatio: number; // percentage
  totalResourceQuantity: number;
  totalAllocatedQuantity: number;
  categoryBreakdown: CategoryVolumeItem[];
  distributionBreakdown: DistributionCategoryItem[];
}

export interface PlatformNgoNetworkMetrics {
  totalNgos: number;
  verifiedNgos: number;
  pendingNgos: number;
  activeNgosInWindow: number;
}

export interface PlatformBeneficiaryMetrics {
  totalActive: number;
  assistedInWindow: number;
  coverageRate: number; // percentage
}

export interface PlatformVolunteerMetrics {
  totalDrives: number;
  completedDrives: number;
  totalRegistrations: number;
  presentRegistrations: number;
  attendanceRate: number; // percentage
  totalVolunteerHours: number;
}

export interface PlatformAnalyticsSummary {
  timeWindowDays: number;
  donations: PlatformDonationMetrics;
  inventoryAndDistributions: PlatformInventoryMetrics;
  ngoNetwork: PlatformNgoNetworkMetrics;
  beneficiaries: PlatformBeneficiaryMetrics;
  volunteers: PlatformVolunteerMetrics;
}

export interface DailyTrendPoint {
  date: string; // 'YYYY-MM-DD'
  donationsCreated?: number;
  donationsClaimed: number;
  donationsReceived: number;
  distributionsCount: number;
  beneficiariesAssisted: number;
}

export interface NgoIntakeMetrics {
  claimedCount: number;
  receivedCount: number;
  conversionRate: number; // percentage
  avgTurnaroundHours: number;
}

export interface NgoInventoryMetrics {
  totalResourcesCount: number;
  totalQuantity: number;
  allocatedQuantity: number;
  remainingQuantity: number;
  allocationRatio: number; // percentage
  categoryBreakdown: CategoryVolumeItem[];
}

export interface NgoDistributionMetrics {
  totalDistributionsCount: number;
  categoryBreakdown: DistributionCategoryItem[];
}

export interface NgoBeneficiaryMetrics {
  totalActive: number;
  assistedInWindow: number;
  coverageRate: number; // percentage
}

export interface NgoVolunteerMetrics {
  totalDrives: number;
  totalRegistrations: number;
  presentRegistrations: number;
  attendanceRate: number; // percentage
  totalVolunteerHours: number;
}

export interface NgoAnalyticsSummary {
  ngoId: string;
  timeWindowDays: number;
  intake: NgoIntakeMetrics;
  inventory: NgoInventoryMetrics;
  distributions: NgoDistributionMetrics;
  beneficiaries: NgoBeneficiaryMetrics;
  volunteers: NgoVolunteerMetrics;
}
