import { type NextRequest, NextResponse } from "next/server"
import { PI_SESSION_COOKIE, verifyPiSessionCookie } from "@/lib/pi-auth-session"
import { FOUNDER_SESSION_COOKIE, verifyFounderSession } from "@/lib/founder-session"
import { isFounderPiIdentity } from "@/lib/pi-profiles"

export async function GET(request: NextRequest) {
  const piCookie = request.cookies.get(PI_SESSION_COOKIE)?.value
  const piSession = await verifyPiSessionCookie(piCookie)

  if (!piSession) {
    return NextResponse.json({ authenticated: false, user: null, founderUnlocked: false })
  }

  const founderCookie = request.cookies.get(FOUNDER_SESSION_COOKIE)?.value
  const founderUnlocked =
    (await verifyFounderSession(founderCookie)) &&
    isFounderPiIdentity(piSession.username, piSession.uid)

  return NextResponse.json({
    authenticated: true,
    founderUnlocked,
    user: {
      pi_uid: piSession.uid,
      pi_username: piSession.username,
      pi_wallet_address: piSession.walletAddress,
      role: founderUnlocked ? "founder" : piSession.role,
      kyc_status: piSession.kycStatus,
    },
  })
}
