import { type NextRequest, NextResponse } from "next/server"
import { saveSettlementSession } from "@/lib/api-sandbox"
import { insertSupabaseRow } from "@/lib/supabase-bridge"

// EGP -> PI -> SAR cross-border settlement initiation (< 3 seconds total execution target)
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const amountEgp = Number(body?.amountEgp)
    const recipient = typeof body?.recipient === "string" ? body.recipient.trim() : ""

    if (!Number.isFinite(amountEgp) || amountEgp <= 0 || !recipient) {
      return NextResponse.json(
        { error: "Valid amountEgp (>0) and recipient IBAN/Pi handle are required." },
        { status: 400 },
      )
    }

    const egpToPi = 0.000647
    const piToSar = 187.5
    const bridgedPi = Number((amountEgp * egpToPi).toFixed(6))
    const deliveredSar = Number((bridgedPi * piToSar).toFixed(2))
    const feeUsd = 0.008 // < $0.01 cross-border settlement fee

    const nowIso = new Date().toISOString()
    const id = `stl_pi_${Date.now().toString(36)}`
    const txHash = `0x${Buffer.from(`${id}:${recipient}:${amountEgp}`).toString("hex").slice(0, 32)}`

    const session = {
      id,
      corridor: "EGP->PI->SAR" as const,
      amountEgp,
      bridgedPi,
      deliveredSar,
      feeUsd,
      recipient,
      step: "initiated" as const,
      stepsTimeline: [
        { step: "initiated", label: "Initiated (EGP Debited)", timestamp: nowIso, completed: true },
        { step: "converted_to_pi", label: "Converted to Pi Bridge", timestamp: nowIso, completed: false },
        { step: "bridged", label: "Bridged via Stellar/Pi Consensus", timestamp: nowIso, completed: false },
        { step: "delivered", label: "Delivered in SAR Corridor", timestamp: nowIso, completed: false },
      ],
      txHash,
      startedAtMs: Date.now(),
    }

    saveSettlementSession(session)

    await insertSupabaseRow("cross_border_settlements", {
      user_id: "primary",
      corridor: session.corridor,
      amount_egp: amountEgp,
      bridged_pi: bridgedPi,
      delivered_sar: deliveredSar,
      fee_usd: feeUsd,
      recipient_iban_or_handle: recipient,
      step: "initiated",
      tx_hash: txHash,
    })

    return NextResponse.json({
      success: true,
      settlement: session,
      estimatedDurationMs: 2100,
    })
  } catch {
    return NextResponse.json({ error: "Invalid settlement request payload." }, { status: 400 })
  }
}
