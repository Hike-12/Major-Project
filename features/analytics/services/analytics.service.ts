import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import { AppError, ForbiddenError, ValidationError } from "@/lib/errors";
import type {
  DailyTrendPoint,
  NgoAnalyticsSummary,
  PlatformAnalyticsSummary,
} from "../types/analytics.types";

type ServerClient = SupabaseClient<Database>;

/**
 * Fetch platform-wide analytical summary KPIs.
 * Restricted to authenticated Platform Admins.
 */
export async function getPlatformAnalyticsSummary(
  client: ServerClient,
  days = 30,
): Promise<PlatformAnalyticsSummary> {
  const { data, error } = await client.rpc("get_platform_analytics_kpis", {
    p_days: days,
  });

  if (error) {
    if (error.code === "42501" || error.message.includes("Access denied")) {
      throw new ForbiddenError(
        "You do not have administrative authorization to view platform analytics.",
      );
    }
    throw new AppError("DATABASE_ERROR", error.message, 500);
  }

  if (!data) {
    throw new AppError("DATABASE_ERROR", "No analytics data returned.", 500);
  }

  return data as unknown as PlatformAnalyticsSummary;
}

/**
 * Fetch platform-wide daily trend series.
 * Restricted to authenticated Platform Admins.
 */
export async function getPlatformAnalyticsTrends(
  client: ServerClient,
  days = 30,
): Promise<DailyTrendPoint[]> {
  const { data, error } = await client.rpc("get_platform_analytics_trends", {
    p_days: days <= 0 ? 30 : days,
  });

  if (error) {
    if (error.code === "42501" || error.message.includes("Access denied")) {
      throw new ForbiddenError(
        "You do not have administrative authorization to view platform trends.",
      );
    }
    throw new AppError("DATABASE_ERROR", error.message, 500);
  }

  return (data as unknown as DailyTrendPoint[]) || [];
}

/**
 * Fetch NGO-scoped analytical summary KPIs.
 * Restricted to Platform Admins or verified members of the specified NGO.
 */
export async function getNgoAnalyticsSummary(
  client: ServerClient,
  ngoId: string,
  days = 30,
): Promise<NgoAnalyticsSummary> {
  if (!ngoId) {
    throw new ValidationError("An organization identifier is required.");
  }

  const { data, error } = await client.rpc("get_ngo_analytics_kpis", {
    p_ngo_id: ngoId,
    p_days: days,
  });

  if (error) {
    if (error.code === "42501" || error.message.includes("Access denied")) {
      throw new ForbiddenError(
        "You are not authorized to view analytics for this organization.",
      );
    }
    throw new AppError("DATABASE_ERROR", error.message, 500);
  }

  if (!data) {
    throw new AppError("DATABASE_ERROR", "No NGO analytics data returned.", 500);
  }

  return data as unknown as NgoAnalyticsSummary;
}

/**
 * Fetch NGO-scoped daily trend series.
 * Restricted to Platform Admins or verified members of the specified NGO.
 */
export async function getNgoAnalyticsTrends(
  client: ServerClient,
  ngoId: string,
  days = 30,
): Promise<DailyTrendPoint[]> {
  if (!ngoId) {
    throw new ValidationError("An organization identifier is required.");
  }

  const { data, error } = await client.rpc("get_ngo_analytics_trends", {
    p_ngo_id: ngoId,
    p_days: days <= 0 ? 30 : days,
  });

  if (error) {
    if (error.code === "42501" || error.message.includes("Access denied")) {
      throw new ForbiddenError(
        "You are not authorized to view trends for this organization.",
      );
    }
    throw new AppError("DATABASE_ERROR", error.message, 500);
  }

  return (data as unknown as DailyTrendPoint[]) || [];
}
