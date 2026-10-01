/**
 * Online/Offline availability types for the Member Availability feature.
 *
 * Working status is derived — never stored directly — from the combination of:
 *  - is_online (from member_availability)
 *  - active drive registration (from drive_registrations + drives)
 */

export type OnlineStatus = "ONLINE" | "OFFLINE";

/**
 * Derived working status for display purposes.
 * Computed server-side from availability + drive data.
 */
export type WorkingStatus = "AVAILABLE" | "ASSIGNED" | "WORKING" | "OFFLINE";

export interface MemberAvailabilityRecord {
  userId: string;
  isOnline: boolean;
  updatedAt: string;
}

/**
 * Rich availability record used in the NGO Admin dashboard.
 * Includes profile info, online status, and derived working status.
 */
export interface MemberAvailabilityItem {
  userId: string;
  fullName: string;
  email: string;
  role: "NGO_ADMIN" | "NGO_MEMBER" | "VOLUNTEER";
  /** Whether the member has set themselves as Online. */
  isOnline: boolean;
  /** Derived status based on isOnline + active drive assignment. */
  workingStatus: WorkingStatus;
  /** Active drive or task, if any. */
  activeAssignment: {
    driveId: string;
    driveTitle: string;
    driveStatus: string;
    eventDate: string;
    attendanceStatus: string;
  } | null;
  /** Skills from volunteer application, if available. */
  skills: string[];
  /** Interests from volunteer application, if available. */
  interests: string[];
  availabilityUpdatedAt: string | null;
}

export interface NgoMemberAvailabilitySummary {
  totalMembers: number;
  onlineMembers: number;
  availableMembers: number;
  workingMembers: number;
}

export interface NgoMemberAvailabilityResponse {
  ngo: { id: string; name: string };
  members: MemberAvailabilityItem[];
  summary: NgoMemberAvailabilitySummary;
}

/**
 * Filter options for the NGO Admin availability dashboard.
 */
export type AvailabilityFilter =
  "all" | "online" | "offline" | "available" | "assigned_working";
