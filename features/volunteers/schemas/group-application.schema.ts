import { z } from "zod";

const optionalText = (max: number) =>
  z.string().trim().max(max).optional().or(z.literal(""));
const groupTypes = [
  "College / Student Group",
  "Corporate / Employee Group",
  "Community Group",
  "Friends / Family",
  "School Group",
  "Organization / Institution",
  "Other",
] as const;
const groupRoles = [
  "Team Leader",
  "Teacher / Faculty",
  "HR / Corporate Coordinator",
  "Community Leader",
  "Other",
] as const;
const skills = z.array(z.string().trim().min(1).max(80)).min(1).max(10);
const interests = z.array(z.string().trim().min(1).max(80)).min(1).max(5);

export const GroupMemberSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  emailOrPhone: z.string().trim().min(3).max(254),
  ageGroup: z.string().trim().min(1).max(40),
  role: z.enum(["COORDINATOR", "MEMBER"]),
});

export const GroupVolunteerApplicationSchema = z
  .object({
    ngoId: z.string().uuid(),
    groupName: z.string().trim().min(2).max(120),
    groupType: z.enum(groupTypes),
    groupSize: z.number().int().min(2).max(100),
    city: z.string().trim().min(1).max(100),
    description: z
      .string()
      .trim()
      .min(20, "Group description must be at least 20 characters.")
      .max(500, "Group description must be 500 characters or fewer."),
    groupLogoPath: optionalText(500),
    coordinatorFullName: z.string().trim().min(2).max(100),
    coordinatorEmail: z.string().trim().email().max(254),
    coordinatorPhone: z.string().trim().min(7).max(30),
    coordinatorRole: z.enum(groupRoles),
    coordinatorCommunicationPreference: z.enum(["Email", "Phone", "SMS / WhatsApp"]),
    purpose: z.string().trim().min(1).max(500),
    mainActivities: z.string().trim().min(1).max(500),
    durationExisting: z.string().trim().min(1).max(100),
    previousVolunteering: z.boolean(),
    previousOrganization: optionalText(160),
    previousActivityType: optionalText(160),
    previousDuration: optionalText(80),
    previousDescription: optionalText(500),
    skills,
    interests,
    motivation: z
      .string()
      .trim()
      .min(
        20,
        "Group motivation must be at least 20 characters. Please tell us a little more.",
      )
      .max(500, "Group motivation must be 500 characters or fewer."),
    members: z.array(GroupMemberSchema).min(2).max(100),
    preferredDays: z.array(z.string().trim().min(1)).min(1).max(7),
    preferredTimes: z.array(z.string().trim().min(1)).min(1).max(4),
    volunteeringMode: z.enum(["On-site", "Remote", "Hybrid"]),
    commitment: z.enum([
      "One-time group activity",
      "Occasional",
      "Short-term",
      "Long-term",
      "Ongoing",
    ]),
    durationValue: z.number().positive().max(120),
    durationUnit: z.enum(["MONTHS", "YEARS"]),
    confirmsAuthority: z.literal(true),
    confirmsAccuracy: z.literal(true),
    agreesToGuidelines: z.literal(true),
  })
  .superRefine((input, context) => {
    if (input.members.length !== input.groupSize) {
      context.addIssue({
        code: "custom",
        path: ["members"],
        message: "Member count must match group size.",
      });
    }
    if (input.members.filter((member) => member.role === "COORDINATOR").length !== 1) {
      context.addIssue({
        code: "custom",
        path: ["members"],
        message: "Add exactly one coordinator.",
      });
    }
  });

export type GroupVolunteerApplicationInput = z.infer<
  typeof GroupVolunteerApplicationSchema
>;
