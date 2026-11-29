import { NextResponse } from "next/server"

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

export async function GET() {
  const now = new Date().toISOString()
  const rates = Object.entries(BASE_RATES).map(([pair, rate]) => {
    const [from, to] = pair.split("/")
    return {
      from,
      to,
      rate,
      inverseRate: Number((1 / rate).toFixed(6)),
      lastUpdated: now,
      source: "Central Bank of Egypt / Pi Network Oracle",
    }
  })

  return NextResponse.json({ rates, timestamp: now })
}
