import { getAiProvider } from "../providers";
import {
  AI_SYSTEM_PROMPT,
  sanitizeTextForAi,
  wrapUntrustedData,
} from "./ai-redaction.service";
import {
  DONATION_EXTRACTION_JSON_SCHEMA,
  DonationExtractionOutputSchema,
} from "../schemas/ai-extract.schema";
import type {
  DonationExtractionDTO,
  ExtractResponsePayload,
} from "../types/ai-extract.types";

/**
 * Extracts structured donation attributes from free-text donor descriptions.
 * Purely advisory: requires explicit human review and confirmation before submission.
 */
export async function extractDonationAttributes(
  rawText: string,
): Promise<ExtractResponsePayload> {
  const sanitizedInput = sanitizeTextForAi(rawText);
  const provider = getAiProvider();

  if (!provider.isAvailable) {
    const fallback: DonationExtractionDTO = {
      suggestedTitle: "Donated Items",
      suggestedCategory: "OTHER",
      extractedQuantity: null,
      extractedUnit: null,
      estimatedExpiryHours: null,
      specialInstructions: null,
      confidence: "LIMITED",
      extractedNotes: ["AI extraction service is currently offline."],
    };
    return { extraction: fallback, generatedAt: new Date().toISOString() };
  }

  const promptText = `Analyze the unstructured donation text provided in the <DATA> block below.
Extract standardized donation parameters including title, category, quantity, unit, and expiration urgency.

${wrapUntrustedData({ donorText: sanitizedInput }, "DONATION_TEXT")}`;

  const structuredResponse = await provider.generateStructured<unknown>({
    messages: [
      { role: "system", content: AI_SYSTEM_PROMPT },
      { role: "user", content: promptText },
    ],
    jsonSchema: DONATION_EXTRACTION_JSON_SCHEMA,
  });

  const parsed = DonationExtractionOutputSchema.parse(structuredResponse);

  return {
    extraction: parsed,
    generatedAt: new Date().toISOString(),
  };
}
