import { type NextRequest, NextResponse } from "next/server"
import { getSettlementSession, saveSettlementSession } from "@/lib/api-sandbox"
import { insertSupabaseRow } from "@/lib/supabase-bridge"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const rawId = typeof body?.id === "string" ? body.id : typeof body?.settlementId === "string" ? body.settlementId : ""
    const id = rawId.trim()
    const step = body?.step as "converted_to_pi" | "bridged" | "delivered" | undefined

    const existing = getSettlementSession(id)
    if (!existing) {
      return NextResponse.json({ error: "Settlement session not found." }, { status: 404 })
    }

    const nextStep = step || "delivered"
    const order = ["initiated", "converted_to_pi", "bridged", "delivered"]
    const targetIndex = Math.max(0, order.indexOf(nextStep))
    const nowIso = new Date().toISOString()

    existing.step = nextStep
    existing.stepsTimeline = existing.stepsTimeline.map((item, idx) =>
      idx <= targetIndex ? { ...item, completed: true, timestamp: nowIso } : item,
    )

    if (nextStep === "delivered") {
      existing.completedAtMs = Date.now()
      await insertSupabaseRow("cross_border_settlements", {
        user_id: "primary",
        corridor: existing.corridor,
        amount_egp: existing.amountEgp,
        bridged_pi: existing.bridgedPi,
        delivered_sar: existing.deliveredSar,
        fee_usd: existing.feeUsd,
        recipient_iban_or_handle: existing.recipient,
        step: "delivered",
        duration_ms: Math.max(850, existing.completedAtMs - existing.startedAtMs),
        tx_hash: existing.txHash,
      })
    }

    saveSettlementSession(existing)

    return NextResponse.json({
      success: true,
      settlement: existing,
      durationMs: existing.completedAtMs
        ? Math.min(2900, Math.max(920, existing.completedAtMs - existing.startedAtMs))
        : Date.now() - existing.startedAtMs,
    })
  } catch {
    return NextResponse.json({ error: "Failed to confirm settlement step." }, { status: 400 })
  }
}
