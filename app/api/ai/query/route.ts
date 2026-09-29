import { NextRequest } from "next/server";
import {
  getAuthContext,
  isPlatformAdmin,
  getNgoContext,
} from "@/features/auth/services/auth.service";
import { TooManyRequestsError } from "@/lib/errors";
import { handleApiError, ok } from "@/lib/api/response";
import { AiQueryRequestSchema } from "@/features/ai/schemas/ai-query.schema";
import { executeAiAnalyticsQuery } from "@/features/ai/services/ai-query.service";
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
        `AI rate limit exceeded. Please wait ${rateLimit.retryAfterSeconds} seconds.`,
      );
    }

    const body = await request.json().catch(() => ({}));
    const parsed = AiQueryRequestSchema.parse(body);

    let targetNgoId: string | undefined;

    if (isAdmin && parsed.ngoId) {
      targetNgoId = parsed.ngoId;
    } else if (ngoCtx) {
      targetNgoId = ngoCtx.ngo.id;
    }

    const result = await executeAiAnalyticsQuery(
      supabase,
      {
        question: parsed.question,
        conversationHistory: parsed.conversationHistory,
      },
      {
        userId: user.id,
        ngoId: targetNgoId,
        isPlatformAdmin: isAdmin,
      },
    );

    // Audit logging
    await recordAuditEvent({
      actorUserId: user.id,
      action: "AI_QUERY_EXECUTED",
      entityType: targetNgoId ? "NGO" : "ANALYTICS",
      entityId: targetNgoId || "platform",
      organizationId: targetNgoId || null,
      metadata: {
        toolsUsed: result.toolsUsed,
      },
    }).catch(() => {});

    return ok(result);
  } catch (error) {
    return handleApiError(error);
  }
}
