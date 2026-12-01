import { type NextRequest, NextResponse } from "next/server"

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
  goldSource: string
  crypto: LiveAssetQuote[]
  stocks: LiveAssetQuote[]
  updatedAt: string
  error?: string
}

let cachedPayload: { data: LiveMarketPayload; expiresAt: number } | null = null

async function fetchJsonWithTimeout(
  label: string,
  url: string,
  headers: Record<string, string> = {},
  timeoutMs = 5000,
) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: "application/json",
        "User-Agent": "TEOS-BankChain/1.0",
        ...headers,
      },
      cache: "no-store",
    })
    if (!res.ok) {
      const bodyPreview = await res.text().catch(() => "")
      console.error(
        `[Market API Error] ${label} HTTP ${res.status} (${url}): ${bodyPreview.slice(0, 180)}`,
      )
      return null
    }
    return await res.json()
  } catch (err) {
    console.error(`[Market API Error] ${label} fetch failed (${url}):`, err)
    return null
  } finally {
    clearTimeout(timer)
  }
}

export async function GET(request: NextRequest) {
  const forceRefresh = request.nextUrl.searchParams.get("refresh") === "1"
  const now = Date.now()
  if (!forceRefresh && cachedPayload && now < cachedPayload.expiresAt && cachedPayload.data.piUsd !== null) {
    return NextResponse.json(cachedPayload.data)
  }

  // 1. Primary: CoinGecko API (Pi Network + BTC + ETH + USDT + PAXG Gold + SOL + XRP + TON)
  const cgIds = "pi-network,bitcoin,ethereum,tether,pax-gold,solana,ripple,the-open-network"
  const cgHeaders: Record<string, string> = {}
  if (process.env.COINGECKO_API_KEY) {
    cgHeaders["x-cg-demo-api-key"] = process.env.COINGECKO_API_KEY
  }

  const cmcKey = process.env.COINMARKETCAP_API_KEY || process.env.CMC_API_KEY || ""

  const [cgRaw, binanceRaw, okxPiRaw, gatePiRaw, cmcRaw, yahooStocks] = await Promise.all([
    fetchJsonWithTimeout(
      "CoinGecko",
      `https://api.coingecko.com/api/v3/simple/price?ids=${cgIds}&vs_currencies=usd&include_24hr_change=true`,
      cgHeaders,
    ),
    fetchJsonWithTimeout(
      "Binance",
      'https://api.binance.com/api/v3/ticker/24hr?symbols=["BTCUSDT","ETHUSDT","PAXGUSDT","SOLUSDT","XRPUSDT","TONUSDT"]',
    ),
    fetchJsonWithTimeout(
      "OKX-PI",
      "https://www.okx.com/api/v5/market/ticker?instId=PI-USDT",
    ),
    fetchJsonWithTimeout(
      "GateIO-PI",
      "https://api.gateio.ws/api/v4/spot/tickers?currency_pair=PI_USDT",
    ),
    cmcKey
      ? fetchJsonWithTimeout(
          "CoinMarketCap",
          "https://pro-api.coinmarketcap.com/v1/cryptocurrency/quotes/latest?symbol=PI",
          { "X-CMC_PRO_API_KEY": cmcKey },
        )
      : Promise.resolve(null),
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
          `Yahoo-${st.symbol}`,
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

  // Resolve Pi Price in strict priority order:
  // 1. CoinGecko -> 2. OKX / Gate.io / CoinMarketCap -> 3. Unavailable
  let piUsd: number | null = null
  let piChange24hPct: number | null = null
  let piSource = "Price Unavailable - API Offline"

  if (typeof cgRaw?.["pi-network"]?.usd === "number" && cgRaw["pi-network"].usd > 0) {
    piUsd = cgRaw["pi-network"].usd
    piChange24hPct =
      typeof cgRaw?.["pi-network"]?.usd_24h_change === "number"
        ? Number(cgRaw["pi-network"].usd_24h_change.toFixed(2))
        : null
    piSource = "CoinGecko"
  } else if (okxPiRaw?.code === "0" && Array.isArray(okxPiRaw?.data) && okxPiRaw.data[0]?.last) {
    const last = Number(okxPiRaw.data[0].last)
    const open = Number(okxPiRaw.data[0].open24h)
    if (Number.isFinite(last) && last > 0) {
      piUsd = last
      piChange24hPct =
        Number.isFinite(open) && open > 0 ? Number((((last - open) / open) * 100).toFixed(2)) : null
      piSource = "OKX Public API"
    }
  } else if (Array.isArray(gatePiRaw) && gatePiRaw[0]?.last) {
    const last = Number(gatePiRaw[0].last)
    const chg = Number(gatePiRaw[0].change_percentage)
    if (Number.isFinite(last) && last > 0) {
      piUsd = last
      piChange24hPct = Number.isFinite(chg) ? Number(chg.toFixed(2)) : null
      piSource = "Gate.io Public API"
    }
  } else if (typeof cmcRaw?.data?.PI?.quote?.USD?.price === "number") {
    piUsd = cmcRaw.data.PI.quote.USD.price
    const chg = cmcRaw.data.PI.quote.USD.percent_change_24h
    piChange24hPct = typeof chg === "number" ? Number(chg.toFixed(2)) : null
    piSource = "CoinMarketCap"
  } else {
    console.error("[Market API Error] All Pi price APIs failed (CoinGecko, OKX, Gate.io, CMC).")
  }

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
        ? "CoinGecko"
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
      source: piSource,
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
    source: st.usdPrice !== null ? "Yahoo Finance" : "Unavailable",
  }))

  const anyLive = piUsd !== null || crypto.some((c) => c.usdPrice !== null) || stocks.some((s) => s.usdPrice !== null)

  const payload: LiveMarketPayload = {
    available: piUsd !== null,
    piUsd,
    piChange24hPct,
    piSource,
    goldUsdPerOz,
    goldUsdPerGram,
    goldPiPerGram,
    goldSource: goldQuote.source,
    crypto,
    stocks,
    updatedAt: new Date().toISOString(),
    ...(piUsd === null ? { error: "Price Unavailable - API Offline" } : {}),
    ...(!anyLive ? { error: "Price Unavailable - API Offline" } : {}),
  }

  if (piUsd !== null) {
    cachedPayload = { data: payload, expiresAt: now + 25_000 }
  } else {
    cachedPayload = null
  }

  return NextResponse.json(payload)
}
