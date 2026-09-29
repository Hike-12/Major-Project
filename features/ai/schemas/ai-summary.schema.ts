import { z } from "zod";

export const ExecutiveSummaryRequestSchema = z.object({
  scope: z.enum(["PLATFORM", "NGO"]),
  ngoId: z.string().uuid().optional(),
  windowDays: z.coerce.number().int().min(1).max(90).default(30),
});

export const ExecutiveSummaryOutputSchema = z.object({
  overview: z.string().min(10).max(1000),
  highlights: z.array(z.string().min(3).max(300)).min(1).max(6),
  operationalBottlenecks: z.array(z.string().min(3).max(300)).max(6),
  recommendedActions: z.array(z.string().min(3).max(300)).min(1).max(6),
  limitations: z.array(z.string().min(3).max(300)).max(5),
});

/**
 * Strict JSON Schema specification for Groq Structured Output format (strict: true).
 */
export const EXECUTIVE_SUMMARY_JSON_SCHEMA = {
  name: "executive_summary_response",
  strict: true,
  schema: {
    type: "object",
    properties: {
      overview: {
        type: "string",
        description:
          "Concise 2-3 sentence executive overview summarizing core throughput and health.",
      },
      highlights: {
        type: "array",
        items: { type: "string" },
        description:
          "List of 2-4 key operational achievements grounded in the provided numbers.",
      },
      operationalBottlenecks: {
        type: "array",
        items: { type: "string" },
        description:
          "List of observed bottlenecks or zero-velocity signals grounded in the data.",
      },
      recommendedActions: {
        type: "array",
        items: { type: "string" },
        description:
          "Actionable human-decision suggestions (e.g. claim nearby food supplies, schedule drive).",
      },
      limitations: {
        type: "array",
        items: { type: "string" },
        description:
          "Any observed data gaps, short observation windows, or baseline limitations.",
      },
    },
    required: [
      "overview",
      "highlights",
      "operationalBottlenecks",
      "recommendedActions",
      "limitations",
    ],
    additionalProperties: false,
  },
};
