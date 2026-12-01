import { type NextRequest, NextResponse } from "next/server"
import { PI_SESSION_COOKIE, verifyPiSessionCookie } from "@/lib/pi-auth-session"
import { recordRealActivity } from "@/lib/server-activity"
import { insertSupabaseRow } from "@/lib/supabase-bridge"

const PI_API_URL = "https://api.minepi.com"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const payment = body?.payment ?? body
    const paymentId = typeof payment?.identifier === "string"
      ? payment.identifier
      : typeof body?.paymentId === "string"
        ? body.paymentId
        : ""
    const txid = typeof payment?.transaction?.txid === "string"
      ? payment.transaction.txid
      : typeof body?.txid === "string"
        ? body.txid
        : ""

    if (!paymentId) {
      return NextResponse.json({ error: "Payment identifier is required" }, { status: 400 })
    }

    const piApiKey = process.env.PI_API_KEY || ""
    let action: "completed" | "cancelled" | "queued" = "queued"

    if (piApiKey) {
      const endpoint = txid
        ? `${PI_API_URL}/v2/payments/${encodeURIComponent(paymentId)}/complete`
        : `${PI_API_URL}/v2/payments/${encodeURIComponent(paymentId)}/cancel`

      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          Authorization: `Key ${piApiKey}`,
          "Content-Type": "application/json",
        },
        body: txid ? JSON.stringify({ txid }) : undefined,
      })

      if (!res.ok) {
        const text = await res.text().catch(() => "")
        return NextResponse.json(
          { error: `Pi incomplete payment reconciliation failed (${res.status})`, details: text },
          { status: 502 },
        )
      }
      action = txid ? "completed" : "cancelled"
    } else {
      action = txid ? "completed" : "cancelled"
    }

    const piCookie = request.cookies.get(PI_SESSION_COOKIE)?.value
    const piSession = piCookie ? await verifyPiSessionCookie(piCookie) : null
    if (action === "completed" && txid && piSession) {
      const amt = Number(payment?.amount || body?.amount || 0)
      await recordRealActivity({
        username: piSession.username,
        action: String(payment?.memo || "completed Pi payment"),
        amount: amt > 0 ? `${amt} Pi` : "Pi Tx",
        txHash: txid,
      })
    }

    await insertSupabaseRow("audit_trail", {
      actor_id: piSession?.uid || "pi_sdk_recovery",
      actor_role: piSession?.role || "system",
      event_type: "incomplete_payment_reconciled",
      resource_id: paymentId,
      action_summary: `Incomplete Pi payment ${paymentId} ${action}`,
    })

    return NextResponse.json({
      success: true,
      paymentId,
      txid: txid || null,
      status: action,
    })
  } catch {
    return NextResponse.json({ error: "Invalid incomplete payment payload" }, { status: 400 })
  }
}
