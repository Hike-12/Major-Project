import { type NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/response";
import { requireAuth } from "@/features/auth/services/auth.service";
import { cancelDonation } from "@/features/donations/services/donation.service";

export const runtime = "nodejs";

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { user } = await requireAuth();
    const { id } = await context.params;
    return ok(await cancelDonation(user.id, id));
  } catch (error) {
    return handleApiError(error);
  }
}
