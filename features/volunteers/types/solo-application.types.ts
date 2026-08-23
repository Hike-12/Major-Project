import type { PublicNgoItem } from "@/features/ngo/services/public-ngo.service";

export interface CertificationDraft {
  name: string;
  issuingOrganization: string;
  year: string;
}

export interface SoloApplicationDraft {
  ngoId: string;
  fullName: string;
  email: string;
  phone: string;
  city: string;
  stateRegion: string;
  country: string;
  dateOfBirth: string;
  gender: string;
  profilePhotoPath: string;
  educationLevel: "School" | "Diploma" | "Undergraduate" | "Postgraduate" | "Other";
  fieldOfStudy: string;
  institutionName: string;
  currentlyStudying: boolean;
  currentCourse: string;
  occupation: string;
  organizationName: string;
  yearsOfExperience: string;
  languages: string[];
  certifications: CertificationDraft[];
  previousVolunteering: boolean;
  previousOrganizationName: string;
  previousRole: string;
  previousDuration: string;
  previousResponsibilities: string;
  skills: string[];
  interests: string[];
  motivation: string;
  frequency:
    "Occasionally" | "Once a week" | "2–3 days a week" | "4–5 days a week" | "Flexible";
  preferredDays: string[];
  preferredTimes: string[];
  volunteeringMode: "On-site" | "Remote" | "Hybrid";
  commitment: "One-time" | "Short-term" | "Long-term" | "Ongoing";
  durationValue: string;
  durationUnit: "MONTHS" | "YEARS";
  confirmsAccuracy: boolean;
  agreesToGuidelines: boolean;
  understandsReview: boolean;
}

export interface SubmittedVolunteerApplication {
  id: string;
  ngo_id: string;
  application_type: "SOLO";
  status: "PENDING";
  created_at: string;
}

export interface SelectedNgoProps {
  ngo: PublicNgoItem | undefined;
}
