import { type NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/response";
import { createClient } from "@/lib/supabase/server";
import { getNgoContext, isPlatformAdmin } from "@/features/auth/services/auth.service";
import { MapFilterQuerySchema } from "@/features/maps/schemas/map.schema";
import { getAuthorizedMapPoints } from "@/features/maps/services/map.service";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    let isSuperAdmin = false;
    let ngoId: string | null = null;
    let ngoRole: string | null = null;

    if (user) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();

      if (profile) {
        isSuperAdmin = isPlatformAdmin(profile);
      }

      const ngoCtx = await getNgoContext(supabase, user.id);
      if (ngoCtx && ngoCtx.ngo.verification_status === "VERIFIED") {
        ngoId = ngoCtx.ngo.id;
        ngoRole = ngoCtx.membership.role;
      }
    }

    const searchParams = Object.fromEntries(request.nextUrl.searchParams);
    const parsed = MapFilterQuerySchema.parse(searchParams);

    const points = await getAuthorizedMapPoints(
      {
        userId: user?.id ?? null,
        isPlatformAdmin: isSuperAdmin,
        ngoId,
        ngoRole,
      },
      {
        selectedLayers: parsed.layers,
        searchQuery: parsed.search,
        categoryFilter: parsed.category,
        radiusKm: parsed.radiusKm,
        centerLat: parsed.lat,
        centerLng: parsed.lng,
        sortBy: parsed.sortBy,
      },
    );

    return ok(points);
  } catch (error) {
    return handleApiError(error);
  }
}
