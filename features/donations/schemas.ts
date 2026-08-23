import { z } from "zod";

export const donationTypes = [
  "FOOD",
  "CLOTHES",
  "MEDICINES",
  "BOOKS",
  "ELECTRONICS",
  "HOUSEHOLD_ITEMS",
  "OTHER",
] as const;

const detailsSchema = z
  .object({
    foodType: z.string().trim().max(80).optional(),
    preparationAt: z.string().optional(),
    bestBeforeAt: z.string().optional(),
    dietaryType: z.string().trim().max(40).optional(),
    storageCondition: z.string().trim().max(120).optional(),
    pickupDeadline: z.string().optional(),
    category: z.string().trim().max(80).optional(),
    condition: z.string().trim().max(80).optional(),
    sizeRange: z.string().trim().max(80).optional(),
    medicineName: z.string().trim().max(120).optional(),
    expiryDate: z.string().optional(),
    packagingCondition: z.string().trim().max(80).optional(),
    storageRequirement: z.string().trim().max(120).optional(),
    language: z.string().trim().max(80).optional(),
    ageGradeLevel: z.string().trim().max(80).optional(),
    deviceType: z.string().trim().max(80).optional(),
    brandModel: z.string().trim().max(120).optional(),
    workingCondition: z.string().trim().max(80).optional(),
  })
  .catchall(z.union([z.string(), z.number(), z.boolean()]));

export const createDonationSchema = z.object({
  donationType: z.enum(donationTypes),
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().max(4000).optional().default(""),
  quantity: z.number().positive().max(1000000),
  unit: z.string().trim().min(1).max(40),
  donorType: z.string().trim().min(1).max(80).default("Individual"),
  address: z.string().trim().min(3).max(500),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  availableFrom: z.string().datetime({ offset: true }),
  availableUntil: z.string().datetime({ offset: true }),
  expiryAt: z.string().datetime({ offset: true }).nullable().optional(),
  images: z.array(z.string().max(3_000_000)).max(5).default([]),
  specialInstructions: z.string().trim().max(4000).optional().default(""),
  details: detailsSchema.default({}),
});

export type CreateDonationInput = z.infer<typeof createDonationSchema>;
