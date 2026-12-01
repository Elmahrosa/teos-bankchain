import { NextResponse } from "next/server"
import { TEOS_MINT } from "@/lib/teos-contract"

export const dynamic = "force-dynamic"

export async function GET() {
  const updatedAt = new Date().toISOString()

  // 1. Jupiter Price API v2 (Solana DEX aggregator live feed)
  for (const jupUrl of [
    `https://api.jup.ag/price/v2?ids=${TEOS_MINT}`,
    `https://lite-api.jup.ag/price/v2?ids=${TEOS_MINT}`,
  ]) {
    try {
      const res = await fetch(jupUrl, {
        headers: { Accept: "application/json" },
        cache: "no-store",
      })
      if (res.ok) {
        const json = (await res.json()) as {
          data?: Record<string, { price?: string | number }>
        }
        const raw = json?.data?.[TEOS_MINT]?.price
        const parsed = raw !== undefined ? Number(raw) : NaN
        if (Number.isFinite(parsed) && parsed > 0) {
          return NextResponse.json({
            usdPrice: parsed,
            source: "Jupiter Solana DEX",
            updatedAt,
            available: true,
          })
        }
      }
    } catch (err) {
      console.error(`[api/teos/price] Jupiter (${jupUrl}) failed:`, err)
    }
  }

  // 2. CoinGecko Solana SPL contract price
  try {
    const cgHeaders: Record<string, string> = { Accept: "application/json" }
    if (process.env.COINGECKO_API_KEY) {
      cgHeaders["x-cg-demo-api-key"] = process.env.COINGECKO_API_KEY
    }
    const res = await fetch(
      `https://api.coingecko.com/api/v3/simple/token_price/solana?contract_addresses=${TEOS_MINT}&vs_currencies=usd`,
      { headers: cgHeaders, cache: "no-store" },
    )
    if (res.ok) {
      const json = (await res.json()) as Record<string, { usd?: number }>
      const entry = json[TEOS_MINT] || json[TEOS_MINT.toLowerCase()]
      if (entry && typeof entry.usd === "number" && entry.usd > 0) {
        return NextResponse.json({
          usdPrice: entry.usd,
          source: "CoinGecko Solana",
          updatedAt,
          available: true,
        })
      }
    }
  } catch (err) {
    console.error("[api/teos/price] CoinGecko failed:", err)
  }

  // 3. Birdeye Public API (if BIRDEYE_API_KEY configured)
  const birdeyeKey = process.env.BIRDEYE_API_KEY?.trim()
  if (birdeyeKey) {
    try {
      const res = await fetch(
        `https://public-api.birdeye.so/defi/price?address=${TEOS_MINT}`,
        {
          headers: {
            Accept: "application/json",
            "X-API-KEY": birdeyeKey,
            "x-chain": "solana",
          },
          cache: "no-store",
        },
      )
      if (res.ok) {
        const json = (await res.json()) as { data?: { value?: number } }
        const val = json?.data?.value
        if (typeof val === "number" && val > 0) {
          return NextResponse.json({
            usdPrice: val,
            source: "Birdeye Solana",
            updatedAt,
            available: true,
          })
        }
      }
    } catch (err) {
      console.error("[api/teos/price] Birdeye failed:", err)
    }
  }

  // All real feeds failed or have no active liquidity pool quote
  return NextResponse.json({
    usdPrice: null,
    source: "Jupiter / CoinGecko / Birdeye",
    updatedAt,
    available: false,
    error: "Price Unavailable",
  })
}
