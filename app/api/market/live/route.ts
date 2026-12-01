import { type NextRequest, NextResponse } from "next/server"
import { getMarketPricesSnapshot, type LiveAssetQuote, type MarketPricesPayload } from "@/lib/server-market-prices"

export type { LiveAssetQuote }
export type LiveMarketPayload = MarketPricesPayload

export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
  const forceRefresh = request.nextUrl.searchParams.get("refresh") === "1"
  const snapshot = await getMarketPricesSnapshot(forceRefresh)
  return NextResponse.json(snapshot, {
    status: 200,
    headers: {
      "Cache-Control": "no-store, max-age=0",
      "X-TEOS-Market-Status": snapshot.status,
    },
  })
}
