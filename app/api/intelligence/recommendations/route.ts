import { NextRequest } from "next/server";
import {
  getAuthContext,
  isPlatformAdmin,
  getNgoContext,
} from "@/features/auth/services/auth.service";
import { ForbiddenError } from "@/lib/errors";
import { handleApiError, ok } from "@/lib/api/response";
import { RecommendationQuerySchema } from "@/features/intelligence/schemas/intelligence.schema";
import { generateDonationRecommendations } from "@/features/intelligence/services/recommendation-matcher.service";

export const runtime = "nodejs";

export async function GET(request: NextRequest): Promise<Response> {
  try {
    const { supabase, user, profile } = await getAuthContext();
    const isAdmin = isPlatformAdmin(profile);
    const ngoCtx = await getNgoContext(supabase, user.id);

    // Authorization: User must be a Platform Admin or verified NGO member
    let targetNgoId: string | undefined;

    const url = new URL(request.url);
    const parsedQuery = RecommendationQuerySchema.parse({
      ngoId: url.searchParams.get("ngoId") || undefined,
      limit: url.searchParams.get("limit") || undefined,
      minScore: url.searchParams.get("minScore") || undefined,
    });

    if (isAdmin) {
      if (!parsedQuery.ngoId && !ngoCtx) {
        throw new ForbiddenError("Platform Admin must specify a valid ?ngoId parameter.");
      }
      targetNgoId = parsedQuery.ngoId || ngoCtx?.ngo.id;
    } else {
      if (!ngoCtx) {
        throw new ForbiddenError(
          "You must be an NGO member to access donation recommendations.",
        );
      }
      if (ngoCtx.ngo.verification_status !== "VERIFIED") {
        throw new ForbiddenError(
          "NGO must be verified to view donation recommendations.",
        );
      }
      targetNgoId = ngoCtx.ngo.id;
    }

    if (!targetNgoId) {
      throw new ForbiddenError("Target organization context could not be resolved.");
    }

    const payload = await generateDonationRecommendations(
      supabase,
      targetNgoId,
      parsedQuery.limit,
      parsedQuery.minScore,
    );

    return ok(payload);
  } catch (error) {
    return handleApiError(error);
  }
}
