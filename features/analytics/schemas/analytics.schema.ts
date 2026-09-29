import { z } from "zod";

export const AnalyticsTimeWindowSchema = z
  .enum(["7d", "30d", "90d", "all"])
  .default("30d");

export const AnalyticsQueryParamSchema = z.object({
  window: AnalyticsTimeWindowSchema.optional().default("30d"),
  ngoId: z.string().uuid("Invalid NGO identifier").optional(),
});

export type AnalyticsQueryParams = z.infer<typeof AnalyticsQueryParamSchema>;

/**
 * Converts a time window string to its equivalent number of days.
 * "all" returns 0 or null (unbounded historical window).
 */
export function windowToDays(window: string): number {
  switch (window) {
    case "7d":
      return 7;
    case "90d":
      return 90;
    case "all":
      return 0; // 0 signals all-time in SQL RPCs
    case "30d":
    default:
      return 30;
  }
}
