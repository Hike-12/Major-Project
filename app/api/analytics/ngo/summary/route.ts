import { type NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/response";
import {
  getAuthContext,
  isPlatformAdmin,
  requireVerifiedNgoUser,
} from "@/features/auth/services/auth.service";
import { getNgoAnalyticsSummary } from "@/features/analytics/services/analytics.service";
import { windowToDays } from "@/features/analytics/schemas/analytics.schema";
import { ForbiddenError } from "@/lib/errors";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const windowParam = searchParams.get("window") || "30d";
    const requestedNgoId = searchParams.get("ngoId");
    const days = windowToDays(windowParam);

    const auth = await getAuthContext();
    let targetNgoId: string;

    if (isPlatformAdmin(auth.profile)) {
      if (!requestedNgoId) {
        throw new ForbiddenError(
          "Platform admins must specify an ngoId query parameter.",
        );
      }
      targetNgoId = requestedNgoId;
    } else {
      const ngoCtx = await requireVerifiedNgoUser();
      targetNgoId = ngoCtx.ngo.ngo.id;
    }

    const summary = await getNgoAnalyticsSummary(auth.supabase, targetNgoId, days);
    return ok(summary);
  } catch (error) {
    return handleApiError(error);
  }
}
