import type { Database } from "@/lib/database.types";
import type { WorkingStatus } from "@/features/availability/types/availability.types";

export type MemberAssignmentRow =
  Database["public"]["Tables"]["member_assignments"]["Row"];
export type AssignmentType = "DONATION_COLLECTION" | "DRIVE_TASK";
export type AssignmentStatus = "ASSIGNED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";

/**
 * Score breakdown for Donation Collection recommendation.
 */
export interface DonationCollectorScoreBreakdown {
  availabilityScore: number; // 25% weight
  distanceScore: number; // 25% weight
  workloadScore: number; // 20% weight
  transportationScore: number; // 20% weight
  skillsScore: number; // 10% weight
  rawWeightedScore: number;
}

/**
 * Score breakdown for Task & Drive Volunteer recommendation.
 */
export interface DriveVolunteerScoreBreakdown {
  skillsScore: number; // 35% weight
  availabilityScore: number; // 25% weight
  workloadScore: number; // 15% weight
  distanceScore: number; // 15% weight
  interestsExperienceScore: number; // 10% weight
  rawWeightedScore: number;
}

/**
 * Recommended candidate for Donation Collection.
 */
export interface DonationCollectorRecommendation {
  memberId: string;
  fullName: string;
  email: string;
  phone: string;
  role: "NGO_ADMIN" | "NGO_MEMBER" | "VOLUNTEER";
  isOnline: boolean;
  workingStatus: WorkingStatus;
  location: string | null;
  distanceKm: number | null;
  activeAssignmentsCount: number;
  matchScore: number; // 0 to 100
  rank: number;
  skills: string[];
  transportationCapability: string | null;
  scoreBreakdown: DonationCollectorScoreBreakdown;
  factualReasons: string[];
  limitations?: string[];
}

/**
 * Recommended candidate for Tasks and Drives.
 */
export interface DriveVolunteerRecommendation {
  volunteerId: string;
  fullName: string;
  email: string;
  phone: string;
  role: "NGO_ADMIN" | "NGO_MEMBER" | "VOLUNTEER";
  isOnline: boolean;
  workingStatus: WorkingStatus;
  location: string | null;
  distanceKm: number | null;
  activeAssignmentsCount: number;
  matchScore: number; // 0 to 100
  rank: number;
  skills: string[];
  matchedSkills: string[];
  interests: string[];
  scoreBreakdown: DriveVolunteerScoreBreakdown;
  factualReasons: string[];
  limitations?: string[];
}

/**
 * Full recommendation result payload for Donation Collection.
 */
export interface DonationRecommendationResult {
  donationId: string;
  donationTitle: string;
  donationCategory: string;
  quantity: number;
  unit: string;
  pickupAddress: string;
  pickupWindow: {
    availableFrom: string;
    availableUntil: string;
    expiryAt: string | null;
  };
  totalEligibleEvaluated: number;
  recommendations: DonationCollectorRecommendation[];
  generatedAt: string;
}

/**
 * Full recommendation result payload for Tasks and Drives.
 */
export interface DriveRecommendationResult {
  driveId: string;
  driveTitle: string;
  driveCategory: string;
  eventDate: string;
  startTime: string;
  endTime: string;
  locationName: string;
  requiredSkills: string[];
  maxVolunteers: number;
  currentlyRegistered: number;
  totalEligibleEvaluated: number;
  recommendations: DriveVolunteerRecommendation[];
  generatedAt: string;
}

/**
 * Formatted Member Assignment with joined entity details.
 */
export interface MemberAssignmentDetail extends MemberAssignmentRow {
  assigned_to_profile?: {
    id: string;
    full_name: string;
  } | null;
  assigned_by_profile?: {
    id: string;
    full_name: string;
  } | null;
  donation?: {
    id: string;
    title: string;
    donation_type: string;
    quantity: number;
    unit: string;
    address: string;
    latitude: number;
    longitude: number;
    available_from: string;
    available_until: string;
    special_instructions: string | null;
  } | null;
  drive?: {
    id: string;
    title: string;
    category: string;
    location_name: string;
    address: string;
    event_date: string;
    start_time: string;
    end_time: string;
    status: string;
  } | null;
}
