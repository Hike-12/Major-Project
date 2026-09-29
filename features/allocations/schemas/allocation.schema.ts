import { z } from "zod";

export const AllocateResourceSchema = z.object({
  resourceId: z.string().uuid("Invalid resource identifier"),
  beneficiaryId: z.string().uuid("Invalid beneficiary identifier"),
  quantity: z
    .number({ message: "Quantity must be a valid number" })
    .positive("Quantity must be greater than zero"),
  notes: z
    .string()
    .trim()
    .max(1000, "Notes cannot exceed 1000 characters")
    .optional()
    .nullable(),
  overrideDuplicate: z.boolean().optional().default(false),
});

export type AllocateResourceSchemaInput = z.infer<typeof AllocateResourceSchema>;
