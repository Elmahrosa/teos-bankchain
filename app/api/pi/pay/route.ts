import { type NextRequest, NextResponse } from "next/server"
import { checkDeveloperApiQuota } from "@/lib/api-sandbox"
import { getServerPlatformState } from "@/lib/server-platform-state"

const piMerchantPayments = new Map<
  string,
  { paymentId: string; amountPi: number; memo: string; merchantId: string; status: string; txid: string; createdAt: string }
>()

export async function POST(request: NextRequest) {
  const platformState = getServerPlatformState()
  if (platformState.globalKillSwitch) {
    return NextResponse.json(
      {
        error: `Global Kill Switch active: ${platformState.killSwitchReason || "All Pi payments paused by Founder."}`,
      },
      { status: 423 },
    )
  }

  const apiKey = request.headers.get("x-api-key")
  const quota = checkDeveloperApiQuota(apiKey)
  if (!quota.allowed) {
    return NextResponse.json(
      { error: "Monthly free quota (10,000 calls) exceeded.", quota },
      { status: 429 },
    )
  }

  try {
    const body = await request.json()
    const amountPi = Number(body?.amountPi)
    const memo = typeof body?.memo === "string" ? body.memo : "Pi Merchant Payment"
    const merchantId = typeof body?.merchantId === "string" ? body.merchantId : "merchant_default"

    if (!Number.isFinite(amountPi) || amountPi <= 0) {
      return NextResponse.json({ error: "amountPi must be a positive number." }, { status: 400 })
    }

    const paymentId = `pipay_${Date.now().toString(36)}`
    const txid = `pi_${Buffer.from(`${paymentId}:${merchantId}`).toString("hex").slice(0, 24)}`
    const record = {
      paymentId,
      amountPi,
      memo,
      merchantId,
      status: quota.environment === "sandbox" ? "sandbox_settled" : "mainnet_settled",
      txid,
      createdAt: new Date().toISOString(),
    }
    piMerchantPayments.set(paymentId, record)

    return NextResponse.json({
      success: true,
      environment: quota.environment,
      payment: record,
      quota,
    })
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 })
  }
}

export async function GET(request: NextRequest) {
  const id = request.nextUrl.searchParams.get("paymentId")
  if (id && piMerchantPayments.has(id)) {
    return NextResponse.json({ payment: piMerchantPayments.get(id) })
  }
  return NextResponse.json({ recentPayments: Array.from(piMerchantPayments.values()).slice(-10) })
}
