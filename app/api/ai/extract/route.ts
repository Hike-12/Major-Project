import { NextRequest } from "next/server";
import { getAuthContext } from "@/features/auth/services/auth.service";
import { TooManyRequestsError } from "@/lib/errors";
import { handleApiError, ok } from "@/lib/api/response";
import { ExtractRequestSchema } from "@/features/ai/schemas/ai-extract.schema";
import { extractDonationAttributes } from "@/features/ai/services/ai-extract.service";
import { checkAiRateLimit } from "@/features/ai/services/ai-rate-limiter";
import { recordAuditEvent } from "@/features/audit/services/audit.service";

export const runtime = "nodejs";

export async function POST(request: NextRequest): Promise<Response> {
  try {
    const { user } = await getAuthContext();

    const rateLimit = checkAiRateLimit(user.id);
    if (!rateLimit.allowed) {
      throw new TooManyRequestsError(
        `AI rate limit exceeded. Please wait ${rateLimit.retryAfterSeconds} seconds.`,
      );
    }

    const body = await request.json().catch(() => ({}));
    const parsed = ExtractRequestSchema.parse(body);

    const result = await extractDonationAttributes(parsed.rawText);

    await recordAuditEvent({
      actorUserId: user.id,
      action: "AI_EXTRACTION_GENERATED",
      entityType: "DONATION",
      entityId: "draft",
      metadata: {
        category: result.extraction.suggestedCategory,
        confidence: result.extraction.confidence,
      },
    }).catch(() => {});

    return ok(result);
  } catch (error) {
    return handleApiError(error);
  }
}
