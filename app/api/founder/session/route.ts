import { type NextRequest, NextResponse } from "next/server"
import { FOUNDER_SESSION_COOKIE, verifyFounderSession } from "@/lib/founder-session"

// Protected by middleware (/api/founder/:path*) + defense-in-depth check here
export async function GET(request: NextRequest) {
  const cookie = request.cookies.get(FOUNDER_SESSION_COOKIE)?.value
  const valid = await verifyFounderSession(cookie)
  if (!valid) {
    return NextResponse.json({ authenticated: false }, { status: 401 })
  }
  return NextResponse.json({
    authenticated: true,
    role: "founder",
    label: "Executive Founder",
    mfaVerified: true,
  })
}
