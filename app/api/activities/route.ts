import { type NextRequest, NextResponse } from "next/server"
import { PI_SESSION_COOKIE, verifyPiSessionCookie } from "@/lib/pi-auth-session"
import {
  listRealActivities,
  recordRealActivity,
  verifyRealActivities,
} from "@/lib/server-activity"

export async function GET(request: NextRequest) {
  try {
    const verify = request.nextUrl.searchParams.get("verify") === "1"
    const activities = await listRealActivities(25)
    const verification = verify ? await verifyRealActivities() : undefined
    return NextResponse.json({
      activities,
      totalReal: activities.length,
      verification,
      updatedAt: new Date().toISOString(),
    })
  } catch (err) {
    console.error("[Activities API Error]", err)
    return NextResponse.json({
      activities: [],
      totalReal: 0,
      updatedAt: new Date().toISOString(),
    })
  }
}

export async function POST(request: NextRequest) {
  try {
    const piCookie = request.cookies.get(PI_SESSION_COOKIE)?.value
    const piSession = piCookie ? await verifyPiSessionCookie(piCookie) : null
    if (!piSession) {
      return NextResponse.json(
        { error: "Connect your Pi Wallet session to record live blockchain activity." },
        { status: 401 },
      )
    }

    const body = await request.json()
    const action = typeof body?.action === "string" ? body.action.trim() : ""
    const amount = typeof body?.amount === "string" ? body.amount.trim() : ""
    const txHash = typeof body?.txHash === "string" ? body.txHash.trim() : ""
    const explorerUrl =
      typeof body?.explorerUrl === "string" ? body.explorerUrl.trim() : undefined

    if (!action || !txHash) {
      return NextResponse.json(
        { error: "action and txHash are required for real activity entries." },
        { status: 400 },
      )
    }

    const saved = await recordRealActivity({
      username: piSession.username,
      action,
      amount: amount || "0 Pi",
      txHash,
      explorerUrl,
    })

    if (!saved) {
      return NextResponse.json(
        { error: "Rejected invalid or forbidden activity record." },
        { status: 400 },
      )
    }

    return NextResponse.json({ success: true, activity: saved })
  } catch (err) {
    console.error("[Activities POST Error]", err)
    return NextResponse.json({ error: "Invalid activity payload." }, { status: 400 })
  }
}
