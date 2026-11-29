import { type NextRequest, NextResponse } from "next/server"
import { checkDeveloperApiQuota } from "@/lib/api-sandbox"

export async function GET(request: NextRequest) {
  const apiKey = request.headers.get("x-api-key")
  const quota = checkDeveloperApiQuota(apiKey)
  if (!quota.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded." }, { status: 429 })
  }

  return NextResponse.json({
    service: "TEOS Pi Bridge Gateway",
    environment: quota.environment,
    mainnetSynced: true,
    blockHeight: 19482710,
    medianSettlementMs: 2140,
    liquidityPool: {
      totalPiLocked: 482950,
      availablePi: 318420,
      merchantsServed: 1428,
      settlementsToday: 3892,
    },
    quota,
    timestamp: new Date().toISOString(),
  })
}
