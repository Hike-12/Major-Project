import { type NextRequest, NextResponse } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  const { supabaseResponse, user } = await updateSession(request);
  const { pathname } = request.nextUrl;

  const isProtectedPath =
    pathname.startsWith("/admin") ||
    pathname.startsWith("/ngo") ||
    pathname.startsWith("/pending-verification") ||
    pathname.startsWith("/rejected-verification") ||
    pathname.startsWith("/ngo-onboarding");

  // Unauthenticated users attempting to access protected routes
  if (isProtectedPath && !user) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("redirectTo", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // If user is authenticated and visits /login or /forgot-password or /reset-password,
  // let them visit or let the client-side/server-side destination resolution take over
  // (We don't hard-redirect here so that password reset recovery flows work smoothly).

  return supabaseResponse;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - images/ (public images)
     * - api/ (API routes enforce server-side auth independently)
     */
    "/((?!_next/static|_next/image|favicon.ico|images/|api/).*)",
  ],
};
