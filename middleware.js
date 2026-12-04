import { NextResponse } from "next/server";
import { SESSION_COOKIE, verifySession } from "@/lib/session";

const USER_PAGES = ["/account", "/checkout", "/orders", "/wishlist", "/reminders"];

export async function middleware(request) {
  const { pathname, search } = request.nextUrl;
  const session = await verifySession(request.cookies.get(SESSION_COOKIE)?.value);

  const needsAdmin = pathname.startsWith("/admin") && pathname !== "/admin/login";
  const needsUser = USER_PAGES.some((p) => pathname === p || pathname.startsWith(p + "/"));

  if ((needsAdmin || needsUser) && !session) {
    const url = request.nextUrl.clone();
    url.pathname = needsAdmin ? "/admin/login" : "/login";
    url.search = `?next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
  }
  if (needsAdmin && session.role !== "admin") {
    const url = request.nextUrl.clone();
    url.pathname = "/admin/login";
    url.search = "?denied=1";
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/account/:path*", "/checkout/:path*", "/orders/:path*", "/wishlist", "/reminders"],
};
