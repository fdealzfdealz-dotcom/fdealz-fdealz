import { NextResponse, type NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Never redirect Next.js RSC / router prefetch requests in middleware;
  // client shells (AdminShell / AuthProvider) handle token refresh & redirects cleanly
  // without risking raw RSC payload responses in the browser.
  const isRscOrPrefetch =
    request.headers.has("rsc") ||
    request.headers.has("next-router-prefetch") ||
    request.nextUrl.searchParams.has("_rsc");

  if (isRscOrPrefetch) {
    return NextResponse.next();
  }

  const hasSessionCookie = Boolean(
    request.cookies.get("access_token")?.value ||
      request.cookies.get("refresh_token")?.value
  );

  if (pathname.startsWith("/dashboard") && !hasSessionCookie) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Customers sign in before checkout; their cart comes with them
  if (pathname === "/checkout" && !hasSessionCookie) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", `${pathname}${request.nextUrl.search}`);
    return NextResponse.redirect(loginUrl);
  }

  if (
    pathname.startsWith("/admin") &&
    pathname !== "/admin/login" &&
    !hasSessionCookie
  ) {
    const adminLoginUrl = new URL("/admin/login", request.url);
    adminLoginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(adminLoginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/admin/:path*", "/checkout"],
};
