import { NextResponse, type NextRequest } from "next/server";

// Optimistic check only: visitors with no session cookie are sent to the home page.
// Real validation (DB lookup + role checks) happens in src/server/auth/session.ts.
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isPublic =
    pathname === "/" || pathname.startsWith("/login") || pathname.startsWith("/api/health");

  if (!isPublic && !request.cookies.has("session")) {
    return NextResponse.redirect(new URL("/", request.url));
  }
  return NextResponse.next();
}

export const config = {
  // Skip Next internals and static files (anything with a file extension).
  matcher: ["/((?!_next/static|_next/image|.*\\..*).*)"],
};
