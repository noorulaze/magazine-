import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    if (pathname === "/admin/login") {
      const loginRes = NextResponse.next();
      loginRes.headers.set("Cache-Control", "no-store, private, must-revalidate");
      return loginRes;
    }
    const session = request.cookies.get("al_irshad_session")?.value;
    if (!session) {
      const redirectRes = NextResponse.redirect(
        new URL("/admin/login", request.url)
      );
      redirectRes.headers.set("Cache-Control", "no-store, private, must-revalidate");
      return redirectRes;
    }
    const adminRes = NextResponse.next();
    adminRes.headers.set("Cache-Control", "no-store, private, must-revalidate");
    adminRes.headers.set("Pragma", "no-cache");
    return adminRes;
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
