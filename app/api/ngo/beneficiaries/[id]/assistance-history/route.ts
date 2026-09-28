import { type NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/response";
import { requireVerifiedNgoUser } from "@/features/auth/services/auth.service";
import { getBeneficiaryAssistanceHistory } from "@/features/allocations/services/allocation.service";

export const runtime = "nodejs";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { supabase } = await requireVerifiedNgoUser();
    const { id } = await context.params;

    const history = await getBeneficiaryAssistanceHistory(supabase, id);
    return ok(history);
  } catch (error) {
    return handleApiError(error);
  }
}
