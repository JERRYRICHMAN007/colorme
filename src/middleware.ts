import { NextResponse, type NextRequest } from "next/server";
import { refreshSessionToken, SESSION_COOKIE, verifySessionToken } from "@/lib/session";

/**
 * Everything under /admin and /api/admin requires a valid founder session (except login).
 * Each request renews the session, so it ends after 30 minutes without use, and after
 * 8 hours however busy (see lib/session.ts).
 */
export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname === "/admin/login" || pathname === "/api/admin/login") return NextResponse.next();
  // signing out always works, even when the session has already expired
  if (pathname === "/api/admin/logout") return NextResponse.next();

  const session = await verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value);
  if (session) {
    const res = NextResponse.next();
    res.headers.set("X-Robots-Tag", "noindex, nofollow");
    res.headers.set("Cache-Control", "no-store");
    // prefetches aren't the admin doing anything, so they don't renew the session
    const prefetch = req.headers.get("next-router-prefetch") || req.headers.get("purpose") === "prefetch";
    if (!prefetch) {
      const { token, maxAge } = await refreshSessionToken(session);
      res.cookies.set(SESSION_COOKIE, token, {
        httpOnly: true,
        sameSite: "strict",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge,
      });
    }
    return res;
  }
  if (pathname.startsWith("/api/")) return NextResponse.json({ ok: false, error: "Not signed in." }, { status: 401 });
  const url = req.nextUrl.clone();
  url.pathname = "/admin/login";
  url.search = req.cookies.get(SESSION_COOKIE) ? "?expired=1" : "";
  const res = NextResponse.redirect(url);
  res.cookies.delete(SESSION_COOKIE);
  return res;
}

export const config = { matcher: ["/admin/:path*", "/api/admin/:path*"] };
