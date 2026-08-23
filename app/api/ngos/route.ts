import { type NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/response";
import { requireAuth } from "@/features/auth/services/auth.service";
import { listVerifiedNgos } from "@/features/ngo/services/public-ngo.service";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const { supabase } = await requireAuth();
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || undefined;
    const limit = Number(searchParams.get("limit"));
    const offset = Number(searchParams.get("offset"));

    const result = await listVerifiedNgos(supabase, {
      search,
      limit: Number.isFinite(limit) && limit > 0 ? limit : undefined,
      offset: Number.isFinite(offset) && offset >= 0 ? offset : undefined,
    });

    return ok(result);
  } catch (error) {
    return handleApiError(error);
  }
}
