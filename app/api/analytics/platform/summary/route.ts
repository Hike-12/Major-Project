import { type NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/response";
import { requirePlatformAdmin } from "@/features/auth/services/auth.service";
import { getPlatformAnalyticsSummary } from "@/features/analytics/services/analytics.service";
import { windowToDays } from "@/features/analytics/schemas/analytics.schema";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const { supabase } = await requirePlatformAdmin();
    const { searchParams } = new URL(request.url);
    const windowParam = searchParams.get("window") || "30d";
    const days = windowToDays(windowParam);

    const summary = await getPlatformAnalyticsSummary(supabase, days);
    return ok(summary);
  } catch (error) {
    return handleApiError(error);
  }
}
