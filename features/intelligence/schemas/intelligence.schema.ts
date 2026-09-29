import { z } from "zod";

export const RecommendationQuerySchema = z.object({
  ngoId: z.string().uuid().optional(),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  minScore: z.coerce.number().min(0).max(100).default(30),
});

export type RecommendationQueryParams = z.infer<typeof RecommendationQuerySchema>;

export const ForecastQuerySchema = z.object({
  ngoId: z.string().uuid().optional(),
  windowDays: z.coerce.number().int().min(7).max(90).default(30),
  resourceId: z.string().uuid().optional(),
});

export type ForecastQueryParams = z.infer<typeof ForecastQuerySchema>;

export const AnomalyQuerySchema = z.object({
  ngoId: z.string().uuid().optional(),
  windowDays: z.coerce.number().int().min(1).max(90).default(30),
  severity: z.enum(["ALL", "INFO", "WARNING", "HIGH"]).default("ALL"),
});

export type AnomalyQueryParams = z.infer<typeof AnomalyQuerySchema>;
