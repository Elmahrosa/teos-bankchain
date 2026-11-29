import { NextResponse, type NextRequest } from "next/server.js"
import { FOUNDER_SESSION_COOKIE, verifyFounderSession } from "./lib/founder-session"

// Routes reserved for founder-only API access. The public login endpoint
// (/api/auth/founder-login) is intentionally not in this list.
export const FOUNDER_API_PREFIXES = [
  "/api/founder",
  "/api/admin/founder",
  "/api/v1/founder",
  "/api/v1/analytics",
  "/api/v1/treasury",
  "/api/v1/sanctions",
  "/api/v1/system",
] as const

export function isFounderApiPath(pathname: string): boolean {
  return FOUNDER_API_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  const cookie = request.cookies.get(FOUNDER_SESSION_COOKIE)?.value

  if (cookie && (await verifyFounderSession(cookie))) {
    return NextResponse.next()
  }

  if (pathname.startsWith("/api/") || isFounderApiPath(pathname)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const loginUrl = request.nextUrl.clone()
  loginUrl.pathname = "/founder-login"
  loginUrl.search = ""
  return NextResponse.redirect(loginUrl)
}

export const config = {
  matcher: [
    "/founder-dashboard/:path*",
    "/api/founder/:path*",
    "/api/admin/founder/:path*",
    "/api/v1/founder/:path*",
    "/api/v1/analytics/:path*",
    "/api/v1/treasury/:path*",
    "/api/v1/sanctions/:path*",
    "/api/v1/system/:path*",
  ],
}
