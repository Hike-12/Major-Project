import type { Database } from "@/lib/database.types";

export type DriveRow = Database["public"]["Tables"]["drives"]["Row"];
export type DriveRegistrationRow =
  Database["public"]["Tables"]["drive_registrations"]["Row"];
export type DriveCategory = Database["public"]["Enums"]["drive_category"];
export type DriveStatus = Database["public"]["Enums"]["drive_status"];
export type RegistrationStatus = Database["public"]["Enums"]["drive_registration_status"];
export type AttendanceStatus = Database["public"]["Enums"]["drive_attendance_status"];

export interface DriveSummary extends DriveRow {
  ngo_name: string;
  registered_count: number;
  distance_km: number | null;
}

export interface DriveDetail extends DriveSummary {
  registration: DriveRegistrationRow | null;
}

export interface DriveRegistrationWithDrive extends DriveRegistrationRow {
  drive: DriveRow & { ngo_name: string };
}
