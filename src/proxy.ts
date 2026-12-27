import { NextResponse, userAgent, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";
import { MOBILE_PREFIX, VIEW_COOKIE, toAppPath } from "@/lib/view-mode";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // `/m/…` is internal: send direct visits to the public address.
  const appPath = toAppPath(pathname);
  if (appPath !== pathname) {
    const url = request.nextUrl.clone();
    url.pathname = appPath;
    return NextResponse.redirect(url, 307);
  }

  const isMobileView =
    !pathname.startsWith("/_next/") &&
    userAgent(request).device.type === "mobile" &&
    request.cookies.get(VIEW_COOKIE)?.value !== "desktop";

  if (!isMobileView) {
    return await updateSession(request);
  }

  return await updateSession(request, () => {
    const url = request.nextUrl.clone();
    url.pathname =
      pathname === "/" ? MOBILE_PREFIX : `${MOBILE_PREFIX}${pathname}`;
    return NextResponse.rewrite(url, { request });
  });
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * Feel free to modify this pattern to include more paths.
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
