import { type NextRequest, NextResponse } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  const { supabaseResponse, user, supabase } = await updateSession(request);
  const { pathname } = request.nextUrl;

  const isProtectedPath =
    pathname === "/admin" ||
    pathname.startsWith("/admin/") ||
    pathname === "/ngo" ||
    pathname.startsWith("/ngo/") ||
    pathname === "/pending-verification" ||
    pathname.startsWith("/pending-verification/") ||
    pathname === "/rejected-verification" ||
    pathname.startsWith("/rejected-verification/");

  // Unauthenticated users attempting to access protected routes
  if (isProtectedPath && !user) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("redirectTo", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // If user is authenticated and visits auth pages, redirect them to their dashboard
  if (
    user &&
    (pathname === "/login" ||
      pathname === "/forgot-password" ||
      pathname === "/reset-password")
  ) {
    if (supabase) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

      if (profile?.role === "PLATFORM_ADMIN") {
        return NextResponse.redirect(new URL("/admin", request.url));
      } else {
        return NextResponse.redirect(new URL("/ngo", request.url));
      }
    }
  }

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
