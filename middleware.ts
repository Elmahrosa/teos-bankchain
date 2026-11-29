import { NextResponse, type NextRequest } from "next/server.js"
import { FOUNDER_SESSION_COOKIE, verifyFounderSession } from "./lib/founder-session"
import { PI_SESSION_COOKIE, verifyPiSessionCookie } from "./lib/pi-auth-session"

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

// These prefixes handle ledger, compliance, settlement, support or AI-processed
// personal data. They require a verified Pi session (or a founder session).
export const AUTH_REQUIRED_API_PREFIXES = [
  "/api/ai",
  "/api/audit/unauthorized",
  "/api/settlement",
  "/api/v1/ledger",
  "/api/v1/compliance",
  "/api/v1/support/tickets",
] as const

export const AUTH_REQUIRED_API_PATHS = [
  "/api/pi/pay",
  "/api/pi/swap",
  "/api/pi/complete-payment",
] as const

export function isFounderApiPath(pathname: string): boolean {
  return FOUNDER_API_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))
}

export function isAuthRequiredApiPath(pathname: string): boolean {
  return (
    AUTH_REQUIRED_API_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)) ||
    AUTH_REQUIRED_API_PATHS.some((path) => path === pathname)
  )
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  const founderCookie = request.cookies.get(FOUNDER_SESSION_COOKIE)?.value

  if (founderCookie && (await verifyFounderSession(founderCookie))) {
    return NextResponse.next()
  }

  if (isFounderApiPath(pathname) || pathname.startsWith("/api/")) {
    if (isAuthRequiredApiPath(pathname)) {
      const piCookie = request.cookies.get(PI_SESSION_COOKIE)?.value
      if (await verifyPiSessionCookie(piCookie)) {
        return NextResponse.next()
      }
    }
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
    "/api/ai/:path*",
    "/api/audit/unauthorized",
    "/api/settlement/:path*",
    "/api/v1/ledger/:path*",
    "/api/v1/compliance/:path*",
    "/api/v1/support/tickets/:path*",
    "/api/pi/pay",
    "/api/pi/swap",
    "/api/pi/complete-payment",
  ],
}
