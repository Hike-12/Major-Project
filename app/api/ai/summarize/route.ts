import { NextRequest } from "next/server";
import {
  getAuthContext,
  isPlatformAdmin,
  getNgoContext,
} from "@/features/auth/services/auth.service";
import { ForbiddenError, TooManyRequestsError } from "@/lib/errors";
import { handleApiError, ok } from "@/lib/api/response";
import { ExecutiveSummaryRequestSchema } from "@/features/ai/schemas/ai-summary.schema";
import { generateExecutiveSummary } from "@/features/ai/services/ai-summary.service";
import { checkAiRateLimit } from "@/features/ai/services/ai-rate-limiter";
import { recordAuditEvent } from "@/features/audit/services/audit.service";

export const runtime = "nodejs";

export async function POST(request: NextRequest): Promise<Response> {
  try {
    const { supabase, user, profile } = await getAuthContext();
    const isAdmin = isPlatformAdmin(profile);
    const ngoCtx = await getNgoContext(supabase, user.id);

    // Rate Limit Check
    const rateLimit = checkAiRateLimit(user.id);
    if (!rateLimit.allowed) {
      throw new TooManyRequestsError(
        `AI rate limit exceeded. Please wait ${rateLimit.retryAfterSeconds} seconds before requesting a new summary.`,
      );
    }

    const body = await request.json().catch(() => ({}));
    const parsed = ExecutiveSummaryRequestSchema.parse(body);

    let targetNgoId: string | undefined;

    if (parsed.scope === "PLATFORM") {
      if (!isAdmin) {
        throw new ForbiddenError(
          "Platform Admin access required for platform executive summaries.",
        );
      }
    } else {
      if (isAdmin && parsed.ngoId) {
        targetNgoId = parsed.ngoId;
      } else {
        if (!ngoCtx) {
          throw new ForbiddenError(
            "You must be an NGO member to request organization executive summaries.",
          );
        }
        targetNgoId = ngoCtx.ngo.id;
      }
    }

    const result = await generateExecutiveSummary(supabase, {
      scope: parsed.scope,
      ngoId: targetNgoId,
      windowDays: parsed.windowDays,
    });

    // Audit log meaningful generation if not cached
    if (!result.cached) {
      await recordAuditEvent({
        actorUserId: user.id,
        action: "AI_EXECUTIVE_SUMMARY_GENERATED",
        entityType: parsed.scope === "PLATFORM" ? "ANALYTICS" : "NGO",
        entityId: targetNgoId || "platform",
        organizationId: targetNgoId || null,
        metadata: {
          scope: parsed.scope,
          windowDays: parsed.windowDays,
          isFallback: result.summary.isFallback || false,
        },
      }).catch(() => {}); // Non-blocking audit logging
    }

    return ok(result);
  } catch (error) {
    return handleApiError(error);
  }
}
