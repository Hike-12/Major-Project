import { type NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/response";
import { requireVerifiedNgoAdmin } from "@/features/auth/services/auth.service";
import { confirmDonationReceipt } from "@/features/donations/services/donation-claim.service";

export const runtime = "nodejs";

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { supabase, user } = await requireVerifiedNgoAdmin();
    const { id } = await context.params;

    const result = await confirmDonationReceipt(supabase, id, user.id);
    return ok(result);
  } catch (error) {
    return handleApiError(error);
  }
}
