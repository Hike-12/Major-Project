import { z } from "zod";

export const ExtractRequestSchema = z.object({
  rawText: z
    .string()
    .trim()
    .min(5, "Input description must be at least 5 characters")
    .max(2000),
});

export const DonationExtractionOutputSchema = z.object({
  suggestedTitle: z.string().min(3).max(100),
  suggestedCategory: z.enum([
    "FOOD",
    "CLOTHING",
    "MEDICAL",
    "HYGIENE",
    "SHELTER",
    "OTHER",
  ]),
  extractedQuantity: z.number().nullable(),
  extractedUnit: z.string().nullable(),
  estimatedExpiryHours: z.number().nullable(),
  specialInstructions: z.string().nullable(),
  confidence: z.enum(["HIGH", "MEDIUM", "LIMITED"]),
  extractedNotes: z.array(z.string()).max(4),
});

export const DONATION_EXTRACTION_JSON_SCHEMA = {
  name: "donation_text_extraction",
  strict: true,
  schema: {
    type: "object",
    properties: {
      suggestedTitle: {
        type: "string",
        description:
          "Clear standardized donation title (e.g. 'Fresh Apples', 'Winter Blankets').",
      },
      suggestedCategory: {
        type: "string",
        enum: ["FOOD", "CLOTHING", "MEDICAL", "HYGIENE", "SHELTER", "OTHER"],
        description: "Primary relief resource category.",
      },
      extractedQuantity: {
        type: ["number", "null"],
        description: "Extracted numeric item count or weight if mentioned, else null.",
      },
      extractedUnit: {
        type: ["string", "null"],
        description:
          "Standard unit (e.g. 'kg', 'boxes', 'packets', 'units') if mentioned, else null.",
      },
      estimatedExpiryHours: {
        type: ["number", "null"],
        description:
          "Estimated hours until expiration if perishable or mentioned, else null.",
      },
      specialInstructions: {
        type: ["string", "null"],
        description:
          "Special handling instructions (e.g. refrigeration required), else null.",
      },
      confidence: {
        type: "string",
        enum: ["HIGH", "MEDIUM", "LIMITED"],
        description: "Confidence in extraction quality.",
      },
      extractedNotes: {
        type: "array",
        items: { type: "string" },
        description: "Key bullet points extracted from donor text.",
      },
    },
    required: [
      "suggestedTitle",
      "suggestedCategory",
      "extractedQuantity",
      "extractedUnit",
      "estimatedExpiryHours",
      "specialInstructions",
      "confidence",
      "extractedNotes",
    ],
    additionalProperties: false,
  },
};
