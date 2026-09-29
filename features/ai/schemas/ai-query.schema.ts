import { z } from "zod";

export const AiQueryRequestSchema = z.object({
  question: z.string().trim().min(2, "Question must be at least 2 characters").max(500),
  ngoId: z.string().uuid().optional(),
  conversationHistory: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().max(1000),
      }),
    )
    .max(10)
    .optional(),
});
