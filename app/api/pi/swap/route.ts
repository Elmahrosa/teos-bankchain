import { type NextRequest, NextResponse } from "next/server"
import { checkDeveloperApiQuota } from "@/lib/api-sandbox"

const RATES: Record<string, number> = {
  "PI/EGP": 1545,
  "PI/USD": 50,
  "PI/SAR": 187.5,
  "EGP/PI": 0.000647,
  "USD/PI": 0.02,
  "SAR/PI": 0.00533,
}

export async function POST(request: NextRequest) {
  const apiKey = request.headers.get("x-api-key")
  const quota = checkDeveloperApiQuota(apiKey)
  if (!quota.allowed) {
    return NextResponse.json({ error: "Monthly quota exceeded." }, { status: 429 })
  }

  try {
    const body = await request.json()
    const from = String(body?.from || "PI").toUpperCase()
    const to = String(body?.to || "EGP").toUpperCase()
    const amount = Number(body?.amount)

    if (!Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json({ error: "amount must be positive." }, { status: 400 })
    }

    const rate = from === to ? 1 : RATES[`${from}/${to}`]
    if (!rate) {
      return NextResponse.json({ error: `Unsupported Pi swap pair ${from}/${to}` }, { status: 400 })
    }

    const gross = amount * rate
    const fee = Number((gross * 0.002).toFixed(4))
    const netReceived = Number((gross - fee).toFixed(4))

    return NextResponse.json({
      success: true,
      environment: quota.environment,
      swap: {
        id: `swap_${Date.now().toString(36)}`,
        from,
        to,
        amountIn: amount,
        rate,
        fee,
        netReceived,
        settledInMs: 1420,
      },
      quota,
    })
  } catch {
    return NextResponse.json({ error: "Invalid swap request." }, { status: 400 })
  }
}
