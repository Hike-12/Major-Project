import { createAdminClient } from "@/lib/supabase/admin";
import { handleApiError, ok } from "@/lib/api/response";

export const runtime = "nodejs";

/**
 * Minimal backend health check: verifies the server-side Supabase
 * connection is reachable. Exists only to prove the backend foundation works.
 */
export async function GET() {
  try {
    const supabase = createAdminClient();
    const { error } = await supabase
      .from("ngos")
      .select("id", { head: true, count: "exact" });
    if (error) {
      throw error;
    }
    return ok({
      status: "ok",
      database: "reachable",
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
