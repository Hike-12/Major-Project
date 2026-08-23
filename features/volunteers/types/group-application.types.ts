export interface GroupMemberDraft {
  fullName: string;
  emailOrPhone: string;
  ageGroup: string;
  role: "COORDINATOR" | "MEMBER";
}

export interface GroupApplicationDraft {
  ngoId: string;
  groupName: string;
  groupType:
    | "College / Student Group"
    | "Corporate / Employee Group"
    | "Community Group"
    | "Friends / Family"
    | "School Group"
    | "Organization / Institution"
    | "Other";
  groupSize: string;
  city: string;
  description: string;
  groupLogoPath: string;
  coordinatorFullName: string;
  coordinatorEmail: string;
  coordinatorPhone: string;
  coordinatorRole:
    | "Team Leader"
    | "Teacher / Faculty"
    | "HR / Corporate Coordinator"
    | "Community Leader"
    | "Other";
  coordinatorCommunicationPreference: "Email" | "Phone" | "SMS / WhatsApp";
  purpose: string;
  mainActivities: string;
  durationExisting: string;
  previousVolunteering: boolean;
  previousOrganization: string;
  previousActivityType: string;
  previousDuration: string;
  previousDescription: string;
  skills: string[];
  interests: string[];
  motivation: string;
  members: GroupMemberDraft[];
  preferredDays: string[];
  preferredTimes: string[];
  volunteeringMode: "On-site" | "Remote" | "Hybrid";
  commitment:
    "One-time group activity" | "Occasional" | "Short-term" | "Long-term" | "Ongoing";
  durationValue: string;
  durationUnit: "MONTHS" | "YEARS";
  confirmsAuthority: boolean;
  confirmsAccuracy: boolean;
  agreesToGuidelines: boolean;
}
