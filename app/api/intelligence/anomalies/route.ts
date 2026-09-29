import { NextRequest } from "next/server";
import {
  getAuthContext,
  isPlatformAdmin,
  getNgoContext,
} from "@/features/auth/services/auth.service";
import { ForbiddenError } from "@/lib/errors";
import { handleApiError, ok } from "@/lib/api/response";
import { AnomalyQuerySchema } from "@/features/intelligence/schemas/intelligence.schema";
import { detectOperationalAnomalies } from "@/features/intelligence/services/anomaly-detector.service";

export const runtime = "nodejs";

export async function GET(request: NextRequest): Promise<Response> {
  try {
    const { supabase, user, profile } = await getAuthContext();
    const isAdmin = isPlatformAdmin(profile);
    const ngoCtx = await getNgoContext(supabase, user.id);

    const url = new URL(request.url);
    const parsedQuery = AnomalyQuerySchema.parse({
      ngoId: url.searchParams.get("ngoId") || undefined,
      windowDays: url.searchParams.get("windowDays") || undefined,
      severity: url.searchParams.get("severity") || undefined,
    });

    let targetNgoId: string | undefined;

    if (isAdmin) {
      targetNgoId = parsedQuery.ngoId || undefined; // Admin can query platform-wide or specific NGO
    } else {
      if (!ngoCtx) {
        throw new ForbiddenError(
          "You must be an NGO member to view operational review anomalies.",
        );
      }
      targetNgoId = ngoCtx.ngo.id;
    }

    const payload = await detectOperationalAnomalies(supabase, {
      ngoId: targetNgoId,
      windowDays: parsedQuery.windowDays,
      isPlatformAdmin: isAdmin,
    });

    // Optional severity filter
    if (parsedQuery.severity && parsedQuery.severity !== "ALL") {
      payload.anomalies = payload.anomalies.filter(
        (a) => a.severity === parsedQuery.severity,
      );
    }

    return ok(payload);
  } catch (error) {
    return handleApiError(error);
  }
}
