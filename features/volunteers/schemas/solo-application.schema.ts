import { z } from "zod";

const optionalText = (max: number) =>
  z.string().trim().max(max).optional().or(z.literal(""));
const textList = z.array(z.string().trim().min(1).max(80)).max(10);

export const CertificationSchema = z.object({
  name: z.string().trim().min(1).max(120),
  issuingOrganization: z.string().trim().min(1).max(120),
  year: z.number().int().min(1900).max(2100),
  documentPath: z.string().trim().max(500).optional(),
});

export const SoloVolunteerApplicationSchema = z.object({
  ngoId: z.string().uuid(),
  fullName: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254),
  phone: z
    .string()
    .trim()
    .min(7, "Phone number must contain at least 7 characters.")
    .max(30, "Phone number must be 30 characters or fewer."),
  city: z.string().trim().min(1).max(100),
  stateRegion: z.string().trim().min(1).max(100),
  country: z.string().trim().min(1).max(100),
  dateOfBirth: z.string().date().optional().or(z.literal("")),
  gender: optionalText(50),
  profilePhotoPath: optionalText(500),
  educationLevel: z.enum(["School", "Diploma", "Undergraduate", "Postgraduate", "Other"]),
  fieldOfStudy: optionalText(120),
  institutionName: optionalText(160),
  currentlyStudying: z.boolean(),
  currentCourse: optionalText(160),
  occupation: z.string().trim().min(1).max(120),
  organizationName: optionalText(160),
  yearsOfExperience: z.number().min(0).max(99).optional(),
  languages: z.array(z.string().trim().min(1).max(80)).min(1).max(20),
  certifications: z.array(CertificationSchema).max(20),
  previousVolunteering: z.boolean(),
  previousOrganizationName: optionalText(160),
  previousRole: optionalText(120),
  previousDuration: optionalText(80),
  previousResponsibilities: optionalText(1000),
  skills: textList.min(1),
  interests: z.array(z.string().trim().min(1).max(80)).min(1).max(5),
  motivation: z
    .string()
    .trim()
    .min(20, "Motivation must be at least 20 characters. Please tell us a little more.")
    .max(500, "Motivation must be 500 characters or fewer."),
  frequency: z.enum([
    "Occasionally",
    "Once a week",
    "2–3 days a week",
    "4–5 days a week",
    "Flexible",
  ]),
  preferredDays: z.array(z.string().trim().min(1)).min(1).max(7),
  preferredTimes: z.array(z.string().trim().min(1)).min(1).max(4),
  volunteeringMode: z.enum(["On-site", "Remote", "Hybrid"]),
  commitment: z.enum(["One-time", "Short-term", "Long-term", "Ongoing"]),
  durationValue: z.number().positive().max(120),
  durationUnit: z.enum(["MONTHS", "YEARS"]),
  confirmsAccuracy: z.literal(true),
  agreesToGuidelines: z.literal(true),
  understandsReview: z.literal(true),
});

export type SoloVolunteerApplicationInput = z.infer<
  typeof SoloVolunteerApplicationSchema
>;
