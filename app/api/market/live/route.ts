import { NextResponse } from "next/server"

export interface LiveAssetQuote {
  symbol: string
  name: string
  usdPrice: number | null
  change24hPct: number | null
  piPrice: number | null
  source: string
}

export interface LiveMarketPayload {
  available: boolean
  piUsd: number | null
  piChange24hPct: number | null
  piSource: string
  goldUsdPerOz: number | null
  goldUsdPerGram: number | null
  goldPiPerGram: number | null
  crypto: LiveAssetQuote[]
  stocks: LiveAssetQuote[]
  updatedAt: string
  error?: string
}

let cachedPayload: { data: LiveMarketPayload; expiresAt: number } | null = null

async function fetchJsonWithTimeout(url: string, timeoutMs = 4500) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: "application/json", "User-Agent": "TEOS-BankChain/1.0" },
      cache: "no-store",
    })
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

export async function GET() {
  const now = Date.now()
  if (cachedPayload && now < cachedPayload.expiresAt) {
    return NextResponse.json(cachedPayload.data)
  }

  // 1. CoinGecko Simple Price (Pi Network + BTC + ETH + USDT + PAXG Gold + SOL + XRP + TON)
  const cgIds = "pi-network,bitcoin,ethereum,tether,pax-gold,solana,ripple,the-open-network"
  const cgHeaders: Record<string, string> = { Accept: "application/json" }
  if (process.env.COINGECKO_API_KEY) {
    cgHeaders["x-cg-demo-api-key"] = process.env.COINGECKO_API_KEY
  }

  const [cgRaw, binanceRaw, yahooStocks] = await Promise.all([
    fetchJsonWithTimeout(
      `https://api.coingecko.com/api/v3/simple/price?ids=${cgIds}&vs_currencies=usd&include_24hr_change=true`,
    ),
    fetchJsonWithTimeout(
      'https://api.binance.com/api/v3/ticker/24hr?symbols=["BTCUSDT","ETHUSDT","PAXGUSDT","SOLUSDT","XRPUSDT","TONUSDT"]',
    ),
    Promise.all(
      [
        { symbol: "AAPL", name: "Apple Inc." },
        { symbol: "TSLA", name: "Tesla Inc." },
        { symbol: "NVDA", name: "NVIDIA Corp." },
        { symbol: "AMZN", name: "Amazon.com Inc." },
        { symbol: "GOOGL", name: "Alphabet Inc." },
        { symbol: "MSFT", name: "Microsoft Corp." },
      ].map(async (st) => {
        const yData = await fetchJsonWithTimeout(
          `https://query1.finance.yahoo.com/v8/finance/chart/${st.symbol}?interval=1d&range=2d`,
        )
        const meta = yData?.chart?.result?.[0]?.meta
        const price = typeof meta?.regularMarketPrice === "number" ? meta.regularMarketPrice : null
        const prevClose = typeof meta?.chartPreviousClose === "number" ? meta.chartPreviousClose : null
        const chg =
          price !== null && prevClose && prevClose > 0
            ? Number((((price - prevClose) / prevClose) * 100).toFixed(2))
            : null
        return { symbol: st.symbol, name: st.name, usdPrice: price, change24hPct: chg }
      }),
    ),
  ])

  const binanceMap = new Map<string, { price: number; chg: number }>()
  if (Array.isArray(binanceRaw)) {
    for (const row of binanceRaw) {
      const p = Number(row?.lastPrice)
      const c = Number(row?.priceChangePercent)
      if (Number.isFinite(p) && p > 0) {
        binanceMap.set(String(row.symbol), { price: p, chg: Number.isFinite(c) ? c : 0 })
      }
    }
  }

  const piUsd: number | null =
    typeof cgRaw?.["pi-network"]?.usd === "number" ? cgRaw["pi-network"].usd : null
  const piChange24hPct: number | null =
    typeof cgRaw?.["pi-network"]?.usd_24h_change === "number"
      ? Number(cgRaw["pi-network"].usd_24h_change.toFixed(2))
      : null

  const resolveCrypto = (
    symbol: string,
    name: string,
    cgKey: string,
    binancePair?: string,
  ): LiveAssetQuote => {
    const cgEntry = cgRaw?.[cgKey]
    const bnEntry = binancePair ? binanceMap.get(binancePair) : undefined
    const usdPrice =
      typeof cgEntry?.usd === "number"
        ? cgEntry.usd
        : typeof bnEntry?.price === "number"
          ? bnEntry.price
          : null
    const change24hPct =
      typeof cgEntry?.usd_24h_change === "number"
        ? Number(cgEntry.usd_24h_change.toFixed(2))
        : typeof bnEntry?.chg === "number"
          ? Number(bnEntry.chg.toFixed(2))
          : null
    const source =
      typeof cgEntry?.usd === "number"
        ? "CoinGecko API"
        : typeof bnEntry?.price === "number"
          ? "Binance Public API"
          : "Unavailable"
    const piPrice =
      usdPrice !== null && piUsd !== null && piUsd > 0 ? Number((usdPrice / piUsd).toFixed(4)) : null
    return { symbol, name, usdPrice, change24hPct, piPrice, source }
  }

  const goldQuote = resolveCrypto("XAU", "Physical Gold (PAXG)", "pax-gold", "PAXGUSDT")
  const goldUsdPerOz = goldQuote.usdPrice
  const goldUsdPerGram = goldUsdPerOz !== null ? Number((goldUsdPerOz / 31.1035).toFixed(2)) : null
  const goldPiPerGram =
    goldUsdPerGram !== null && piUsd !== null && piUsd > 0
      ? Number((goldUsdPerGram / piUsd).toFixed(2))
      : null

  const crypto: LiveAssetQuote[] = [
    {
      symbol: "PI",
      name: "Pi Network",
      usdPrice: piUsd,
      change24hPct: piChange24hPct,
      piPrice: piUsd !== null ? 1 : null,
      source: piUsd !== null ? "CoinGecko API (pi-network)" : "Unavailable",
    },
    resolveCrypto("USDT", "Tether USD", "tether"),
    resolveCrypto("BTC", "Bitcoin", "bitcoin", "BTCUSDT"),
    resolveCrypto("ETH", "Ethereum", "ethereum", "ETHUSDT"),
    resolveCrypto("SOL", "Solana", "solana", "SOLUSDT"),
    resolveCrypto("XRP", "Ripple XRP", "ripple", "XRPUSDT"),
    resolveCrypto("TON", "Toncoin", "the-open-network", "TONUSDT"),
  ]

  const stocks: LiveAssetQuote[] = yahooStocks.map((st) => ({
    symbol: st.symbol,
    name: st.name,
    usdPrice: st.usdPrice,
    change24hPct: st.change24hPct,
    piPrice:
      st.usdPrice !== null && piUsd !== null && piUsd > 0
        ? Number((st.usdPrice / piUsd).toFixed(2))
        : null,
    source: st.usdPrice !== null ? "Yahoo Finance API" : "Unavailable",
  }))

  const anyLive = crypto.some((c) => c.usdPrice !== null) || stocks.some((s) => s.usdPrice !== null)

  const payload: LiveMarketPayload = {
    available: anyLive,
    piUsd,
    piChange24hPct,
    piSource: piUsd !== null ? "CoinGecko API" : "Unavailable (API rate-limited or offline)",
    goldUsdPerOz,
    goldUsdPerGram,
    goldPiPerGram,
    crypto,
    stocks,
    updatedAt: new Date().toISOString(),
    ...(anyLive ? {} : { error: "External market APIs currently unreachable." }),
  }

  cachedPayload = { data: payload, expiresAt: now + 25_000 }
  return NextResponse.json(payload)
}
