import { type NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/response";
import { requireVerifiedNgoUser } from "@/features/auth/services/auth.service";
import { getRankedBeneficiariesForNgo } from "@/features/beneficiaries/services/beneficiary-urgency.service";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const { ngo } = await requireVerifiedNgoUser();
    const { searchParams } = request.nextUrl;
    const category = searchParams.get("category") || undefined;

    const result = await getRankedBeneficiariesForNgo(ngo.ngo.id, category);
    return ok(result);
  } catch (error) {
    return handleApiError(error);
  }
}
