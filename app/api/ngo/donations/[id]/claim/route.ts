import { type NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/response";
import { requireVerifiedNgoAdmin } from "@/features/auth/services/auth.service";
import { claimDonation } from "@/features/donations/services/donation-claim.service";
import { z } from "zod";

export const runtime = "nodejs";

const ClaimDonationSchema = z.object({
  notes: z.string().trim().max(1000).optional().nullable(),
});

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { supabase, user } = await requireVerifiedNgoAdmin();
    const { id } = await context.params;

    let notes: string | null = null;
    try {
      const body = await request.json();
      const parsed = ClaimDonationSchema.parse(body);
      notes = parsed.notes || null;
    } catch {
      // Body is optional
    }

    const result = await claimDonation(supabase, id, user.id, notes);
    return ok(result, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
