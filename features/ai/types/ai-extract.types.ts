export interface DonationExtractionDTO {
  suggestedTitle: string;
  suggestedCategory: "FOOD" | "CLOTHING" | "MEDICAL" | "HYGIENE" | "SHELTER" | "OTHER";
  extractedQuantity: number | null;
  extractedUnit: string | null;
  estimatedExpiryHours: number | null;
  specialInstructions: string | null;
  confidence: "HIGH" | "MEDIUM" | "LIMITED";
  extractedNotes: string[];
}

export interface ExtractRequestPayload {
  rawText: string;
}

export interface ExtractResponsePayload {
  extraction: DonationExtractionDTO;
  generatedAt: string;
}
