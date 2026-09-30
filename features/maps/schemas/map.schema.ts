import { z } from "zod";

export const MapFilterQuerySchema = z.object({
  layers: z
    .string()
    .optional()
    .transform((val) =>
      val
        ? (val.split(",") as (
            "DONATION" | "NGO" | "BENEFICIARY" | "DISTRIBUTION" | "DRIVE" | "SLUM"
          )[])
        : undefined,
    ),
  search: z.string().trim().optional(),
  category: z.string().trim().optional(),
  radiusKm: z
    .string()
    .optional()
    .transform((val) => (val && val !== "ALL" ? parseFloat(val) : "ALL")),
  lat: z
    .string()
    .optional()
    .transform((val) => (val ? parseFloat(val) : undefined)),
  lng: z
    .string()
    .optional()
    .transform((val) => (val ? parseFloat(val) : undefined)),
  sortBy: z.enum(["distance", "recent", "title"]).optional().default("distance"),
});

export type MapFilterQueryInput = z.infer<typeof MapFilterQuerySchema>;
