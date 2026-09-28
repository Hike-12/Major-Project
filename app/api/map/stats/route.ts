import { handleApiError, ok } from "@/lib/api/response";
import { createClient } from "@/lib/supabase/server";
import { getNgoContext, isPlatformAdmin } from "@/features/auth/services/auth.service";
import { getMapSummaryStats } from "@/features/maps/services/map.service";

export const runtime = "nodejs";

export async function GET() {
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

    const stats = await getMapSummaryStats({
      userId: user?.id ?? null,
      isPlatformAdmin: isSuperAdmin,
      ngoId,
      ngoRole,
    });

    return ok(stats);
  } catch (error) {
    return handleApiError(error);
  }
}
