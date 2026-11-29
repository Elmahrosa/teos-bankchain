import { type NextRequest, NextResponse } from "next/server"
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

    await insertSupabaseRow("audit_trail", {
      actor_id: "pi_sdk_recovery",
      actor_role: "system",
      event_type: "incomplete_payment_reconciled",
      resource_id: paymentId,
      action_summary: `Incomplete Pi payment ${paymentId} ${action}`,
      prev_hash: "0".repeat(64),
      entry_hash: `${Date.now().toString(16)}_${paymentId}`.padEnd(64, "0").slice(0, 64),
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
