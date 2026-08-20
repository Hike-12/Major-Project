import { type NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/response";
import { requirePlatformAdmin } from "@/features/auth/services/auth.service";
import {
  updateNgoVerification,
  type NgoVerificationStatus,
} from "@/features/admin/services/admin-ngo.service";
import { ValidationError } from "@/lib/errors";

export const runtime = "nodejs";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { user } = await requirePlatformAdmin();
    const { id } = await params;

    const body = await request.json().catch(() => ({}));
    const status = body.status as NgoVerificationStatus | undefined;
    const reason = body.reason as string | undefined;

    if (!status || !["VERIFIED", "REJECTED", "SUSPENDED", "PENDING"].includes(status)) {
      throw new ValidationError(
        "A valid verification status is required ('VERIFIED', 'REJECTED', 'SUSPENDED').",
      );
    }

    if (status === "REJECTED" && (!reason || !reason.trim())) {
      throw new ValidationError(
        "A reason is required when rejecting an NGO application.",
      );
    }

    const updated = await updateNgoVerification(user.id, id, status, reason);

    return ok(updated);
  } catch (error) {
    return handleApiError(error);
  }
}
