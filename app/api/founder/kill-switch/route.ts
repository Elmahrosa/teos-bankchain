import { type NextRequest, NextResponse } from "next/server"
import { FOUNDER_SESSION_COOKIE, verifyFounderSession } from "@/lib/founder-session"
import { getRealPlatformTelemetry, setServerKillSwitch } from "@/lib/server-platform-state"

export async function GET() {
  return NextResponse.json(getRealPlatformTelemetry())
}

export async function POST(request: NextRequest) {
  const founderCookie = request.cookies.get(FOUNDER_SESSION_COOKIE)?.value
  const verified = founderCookie ? await verifyFounderSession(founderCookie) : null
  if (!verified) {
    return NextResponse.json({ error: "Founder authentication required." }, { status: 401 })
  }

  try {
    const body = await request.json()
    const paused = Boolean(body?.paused ?? body?.enabled)
    const reason = typeof body?.reason === "string" ? body.reason : ""
    const actor = process.env.FOUNDER_PI_USERNAME
      ? `@${process.env.FOUNDER_PI_USERNAME.replace(/^@/, "")}`
      : "Founder (Verified Cookie + PIN)"
    const updated = setServerKillSwitch(paused, reason, actor)
    return NextResponse.json({
      success: true,
      globalKillSwitch: updated.globalKillSwitch,
      killSwitchReason: updated.killSwitchReason,
      killSwitchUpdatedAt: updated.killSwitchUpdatedAt,
      killSwitchUpdatedBy: updated.killSwitchUpdatedBy,
      killSwitchHistory: updated.killSwitchHistory,
    })
  } catch {
    return NextResponse.json({ error: "Invalid kill-switch payload." }, { status: 400 })
  }
}
