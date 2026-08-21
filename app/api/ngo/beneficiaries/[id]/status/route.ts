import { type NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/response";
import { requireVerifiedNgoUser } from "@/features/auth/services/auth.service";
import { setBeneficiaryStatus } from "@/features/beneficiaries/services/beneficiary.service";
import { ValidationError } from "@/lib/errors";

export const runtime = "nodejs";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { ngo, user } = await requireVerifiedNgoUser();
    const { id } = await params;

    const body = await request.json().catch(() => ({}));
    const status = body.status as "ACTIVE" | "INACTIVE" | undefined;

    if (status !== "ACTIVE" && status !== "INACTIVE") {
      throw new ValidationError("Status must be either 'ACTIVE' or 'INACTIVE'.");
    }

    const updated = await setBeneficiaryStatus(ngo.ngo.id, id, status, user.id);
    return ok(updated);
  } catch (error) {
    return handleApiError(error);
  }
}
