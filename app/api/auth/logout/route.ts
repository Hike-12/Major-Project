import { createClient } from "@/lib/supabase/server";
import { handleApiError, ok } from "@/lib/api/response";

export const runtime = "nodejs";

/**
 * Server-side logout endpoint.
 * Signs out from Supabase Auth and clears session cookies.
 */
export async function POST() {
  try {
    const supabase = await createClient();
    await supabase.auth.signOut();
    return ok({ loggedOut: true });
  } catch (error) {
    return handleApiError(error);
  }
}
