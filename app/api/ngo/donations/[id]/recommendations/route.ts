import { type NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/response";
import { requireVerifiedNgoAdmin } from "@/features/auth/services/auth.service";
import { generateDonationCollectorRecommendations } from "@/features/assignments/services/recommendation-engine.service";

export const runtime = "nodejs";

export async function GET(
  _request: NextRequest,
  props: { params: Promise<{ id: string }> },
): Promise<Response> {
  try {
    const params = await props.params;
    const { supabase, ngo } = await requireVerifiedNgoAdmin();

    const data = await generateDonationCollectorRecommendations(
      supabase,
      params.id,
      ngo.ngo.id,
    );

    return ok(data);
  } catch (error) {
    return handleApiError(error);
  }
}
