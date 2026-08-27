import { z } from "zod";

export const driveCategories = [
  "BEACH_CLEANUP",
  "TREE_PLANTATION",
  "FOOD_DISTRIBUTION",
  "BLOOD_DONATION",
  "COMMUNITY_CLEANUP",
  "EDUCATION",
  "MEDICAL",
  "DISASTER_RELIEF",
  "DONATION_DISTRIBUTION",
  "OTHER",
] as const;

export const driveStatuses = [
  "DRAFT",
  "PUBLISHED",
  "REGISTRATION_CLOSED",
  "ONGOING",
  "COMPLETED",
  "CANCELLED",
] as const;

const boundedText = (max: number) => z.string().trim().max(max);

export const createDriveSchema = z
  .object({
    title: z.string().trim().min(2).max(160),
    category: z.enum(driveCategories),
    description: z.string().trim().min(2).max(10000),
    coverImage: boundedText(3_000_000).nullable().optional(),
    locationName: z.string().trim().min(2).max(160),
    address: z.string().trim().min(3).max(500),
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
    eventDate: z.string().date(),
    startTime: z.string().regex(/^\d{2}:\d{2}$/),
    endTime: z.string().regex(/^\d{2}:\d{2}$/),
    registrationDeadline: z.string().datetime({ offset: true }),
    maxVolunteers: z.number().int().min(1).max(100000).default(100),
    minVolunteers: z.number().int().min(1).max(100000).default(1),
    requiredSkills: z.array(z.string().trim().min(1).max(80)).max(20).default([]),
    ageRequirement: boundedText(120).nullable().optional().default(null),
    volunteerRequirements: boundedText(2000).nullable().optional().default(null),
    equipmentProvided: boundedText(2000).nullable().optional().default(null),
    specialInstructions: boundedText(4000).nullable().optional().default(null),
    status: z.enum(["DRAFT", "PUBLISHED"]).default("PUBLISHED"),
  })
  .superRefine((value, context) => {
    if (value.endTime <= value.startTime) {
      context.addIssue({
        code: "custom",
        path: ["endTime"],
        message: "End time must be after start time.",
      });
    }
    if (value.maxVolunteers < value.minVolunteers) {
      context.addIssue({
        code: "custom",
        path: ["maxVolunteers"],
        message: "Maximum capacity must cover the minimum.",
      });
    }
  });

export const updateDriveStatusSchema = z.object({ status: z.enum(driveStatuses) });
export const attendanceSchema = z.object({
  attendanceStatus: z.enum(["PENDING", "PRESENT", "ABSENT"]),
  volunteerHours: z.number().min(0).max(999.99).default(0),
});

export type CreateDriveInput = z.infer<typeof createDriveSchema>;
export type UpdateDriveStatusInput = z.infer<typeof updateDriveStatusSchema>;
export type AttendanceInput = z.infer<typeof attendanceSchema>;
