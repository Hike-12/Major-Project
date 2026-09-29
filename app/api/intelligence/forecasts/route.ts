import { NextRequest } from "next/server";
import {
  getAuthContext,
  isPlatformAdmin,
  getNgoContext,
} from "@/features/auth/services/auth.service";
import { ForbiddenError } from "@/lib/errors";
import { handleApiError, ok } from "@/lib/api/response";
import { ForecastQuerySchema } from "@/features/intelligence/schemas/intelligence.schema";
import { generateNgoResourceForecasts } from "@/features/intelligence/services/resource-forecaster.service";

export const runtime = "nodejs";

export async function GET(request: NextRequest): Promise<Response> {
  try {
    const { supabase, user, profile } = await getAuthContext();
    const isAdmin = isPlatformAdmin(profile);
    const ngoCtx = await getNgoContext(supabase, user.id);

    const url = new URL(request.url);
    const parsedQuery = ForecastQuerySchema.parse({
      ngoId: url.searchParams.get("ngoId") || undefined,
      windowDays: url.searchParams.get("windowDays") || undefined,
      resourceId: url.searchParams.get("resourceId") || undefined,
    });

    let targetNgoId: string | undefined;

    if (isAdmin) {
      if (!parsedQuery.ngoId && !ngoCtx) {
        throw new ForbiddenError("Platform Admin must specify a valid ?ngoId parameter.");
      }
      targetNgoId = parsedQuery.ngoId || ngoCtx?.ngo.id;
    } else {
      if (!ngoCtx) {
        throw new ForbiddenError(
          "You must be an NGO member to access resource forecasts.",
        );
      }
      targetNgoId = ngoCtx.ngo.id;
    }

    if (!targetNgoId) {
      throw new ForbiddenError("Target organization context could not be resolved.");
    }

    const payload = await generateNgoResourceForecasts(
      supabase,
      targetNgoId,
      parsedQuery.windowDays,
      parsedQuery.resourceId,
    );

    return ok(payload);
  } catch (error) {
    return handleApiError(error);
  }
}
