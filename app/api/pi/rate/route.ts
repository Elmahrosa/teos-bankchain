import { type NextRequest, NextResponse } from "next/server"
import { checkDeveloperApiQuota } from "@/lib/api-sandbox"

export async function GET(request: NextRequest) {
  const apiKey = request.headers.get("x-api-key")
  const quota = checkDeveloperApiQuota(apiKey)

  return NextResponse.json({
    base: "PI",
    oracle: "TEOS Pi Mainnet Oracle + CBE Feed",
    rates: {
      EGP: 1545.0,
      USD: 50.0,
      SAR: 187.5,
      IDR: 792500.0,
    },
    spreadPct: 0.2,
    quota,
    updatedAt: new Date().toISOString(),
  })
}
