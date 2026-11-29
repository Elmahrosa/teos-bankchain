import { type NextRequest, NextResponse } from "next/server"

const BASE_RATES: Record<string, number> = {
  "EGP/USD": 0.0324,
  "USD/EGP": 30.9,
  "EGP/SAR": 0.1215,
  "SAR/EGP": 8.23,
  "USD/SAR": 3.75,
  "SAR/USD": 0.2667,
  "PI/USD": 50.0,
  "USD/PI": 0.02,
  "PI/EGP": 1545.0,
  "EGP/PI": 0.000647,
  "PI/SAR": 187.5,
  "SAR/PI": 0.00533,
}

export async function POST(request: NextRequest) {
  try {
    const { from, to, amount } = await request.json()
    const numAmount = Number(amount)
    if (!from || !to || !Number.isFinite(numAmount) || numAmount <= 0) {
      return NextResponse.json({ error: "Invalid FX quote parameters" }, { status: 400 })
    }

    const rate = from === to ? 1 : BASE_RATES[`${from}/${to}`] || 1
    const convertedAmount = numAmount * rate
    const fees = convertedAmount * 0.002
    const totalAmount = convertedAmount - fees

    return NextResponse.json({
      quoteId: `q_${Date.now().toString(36)}`,
      from,
      to,
      amount: numAmount,
      convertedAmount,
      rate,
      fees,
      totalAmount,
      expiresAt: new Date(Date.now() + 30000).toISOString(),
    })
  } catch {
    return NextResponse.json({ error: "Failed to create FX quote" }, { status: 500 })
  }
}
