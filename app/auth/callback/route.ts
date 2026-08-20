import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

/**
 * Auth Callback Route Handler.
 * Exchanges the recovery/auth `code` for a Supabase session.
 * Redirects to the specified `next` path or `/reset-password`.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/";
  const error = searchParams.get("error");
  const errorDescription = searchParams.get("error_description");

  if (error) {
    console.error("Auth callback error:", error, errorDescription);
    return NextResponse.redirect(
      `${origin}/reset-password?error=${encodeURIComponent(errorDescription || error)}`,
    );
  }

  if (code) {
    const supabase = await createClient();
    const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
    if (!exchangeError) {
      const isRelativeNext = next.startsWith("/") && !next.startsWith("//");
      const targetUrl = isRelativeNext ? `${origin}${next}` : `${origin}/`;
      return NextResponse.redirect(targetUrl);
    }
    console.error("Error exchanging code for session:", exchangeError.message);
    return NextResponse.redirect(
      `${origin}/reset-password?error=expired_or_invalid`,
    );
  }

  return NextResponse.redirect(`${origin}/login`);
}
