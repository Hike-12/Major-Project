import { type NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/response";
import { requireVerifiedNgoUser } from "@/features/auth/services/auth.service";
import { checkBeneficiaryAssistance } from "@/features/allocations/services/allocation.service";

export const runtime = "nodejs";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { supabase } = await requireVerifiedNgoUser();
    const { id } = await context.params;

    const searchParams = request.nextUrl.searchParams;
    const daysParam = searchParams.get("days");
    const days = daysParam ? parseInt(daysParam, 10) : 30;

    const result = await checkBeneficiaryAssistance(
      supabase,
      id,
      Number.isNaN(days) ? 30 : days,
    );
    return ok(result);
  } catch (error) {
    return handleApiError(error);
  }
}
