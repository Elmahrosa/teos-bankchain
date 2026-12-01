export interface AssetPriceQuote {
  price: number | null
  change24hPct: number | null
  source: string
  updatedAt: string
}

export interface PaxgPriceQuote extends AssetPriceQuote {
  pricePerGram: number | null
  piPerGram: number | null
}

export interface LiveAssetQuote {
  symbol: string
  name: string
  usdPrice: number | null
  change24hPct: number | null
  piPrice: number | null
  source: string
}

export interface ProviderAttempt {
  provider: string
  url: string
  ok: boolean
  httpStatus: number | null
  latencyMs: number
  error: string | null
}

export interface FxRatesQuote {
  base: "USD"
  rates: Record<string, number>
  source: string
  updatedAt: string
}

export interface MarketPricesPayload {
  pi: AssetPriceQuote
  paxg: PaxgPriceQuote
  btc: AssetPriceQuote
  eth: AssetPriceQuote
  usdt: AssetPriceQuote
  fx?: FxRatesQuote | null
  status: "LIVE" | "CACHED" | "OFFLINE"
  mode?: "Server" | "Client Fallback" | "Offline"
  cacheAgeSeconds: number
  latencyMs: number
  updatedAt: string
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
  debug: {
    attempts: ProviderAttempt[]
    checkedAt: string
    cacheTtlSeconds: number
  }
  error?: string
}

const CACHE_TTL_MS = 30_000
const FX_CACHE_TTL_MS = 300_000

const g = globalThis as typeof globalThis & {
  __teosMarketPricesCache?: {
    payload: MarketPricesPayload
    fetchedAtMs: number
  } | null
  __teosFxCache?: {
    fx: FxRatesQuote
    fetchedAtMs: number
  } | null
}

async function fetchProviderJson(
  provider: string,
  url: string,
  headers: Record<string, string> = {},
  timeoutMs = 4500,
): Promise<{ data: any; attempt: ProviderAttempt }> {
  const start = Date.now()
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: "application/json",
        "User-Agent": "TEOS-BankChain-V11.2/1.0",
        ...headers,
      },
      cache: "no-store",
    })
    const latencyMs = Date.now() - start
    if (!res.ok) {
      const txt = await res.text().catch(() => "")
      const error = `HTTP ${res.status}: ${txt.slice(0, 140) || res.statusText}`
      console.error(`[api/market/prices] ${provider} failed -> ${error}`)
      return {
        data: null,
        attempt: { provider, url, ok: false, httpStatus: res.status, latencyMs, error },
      }
    }
    const data = await res.json()
    return {
      data,
      attempt: { provider, url, ok: true, httpStatus: res.status, latencyMs, error: null },
    }
  } catch (err) {
    const latencyMs = Date.now() - start
    const error = err instanceof Error ? err.message : "Network/timeout error"
    console.error(`[api/market/prices] ${provider} exception -> ${error}`)
    return {
      data: null,
      attempt: { provider, url, ok: false, httpStatus: null, latencyMs, error },
    }
  } finally {
    clearTimeout(timer)
  }
}

async function fetchRealUsdFxRates(attempts: ProviderAttempt[]): Promise<FxRatesQuote | null> {
  const cachedFx = g.__teosFxCache
  if (cachedFx && Date.now() - cachedFx.fetchedAtMs < FX_CACHE_TTL_MS) {
    return cachedFx.fx
  }
  const res = await fetchProviderJson("Open-ER-API FX", "https://open.er-api.com/v6/latest/USD", {}, 2200)
  attempts.push(res.attempt)
  const rawRates = res.data?.rates as Record<string, number> | undefined
  if (!rawRates || typeof rawRates.IDR !== "number" || typeof rawRates.EGP !== "number") {
    return null
  }
  const fx: FxRatesQuote = {
    base: "USD",
    rates: {
      USD: 1,
      IDR: rawRates.IDR,
      EGP: rawRates.EGP,
      NGN: rawRates.NGN,
      PHP: rawRates.PHP,
      SAR: rawRates.SAR,
      EUR: rawRates.EUR,
      AED: rawRates.AED,
    },
    source: "ExchangeRate-API",
    updatedAt: new Date().toISOString(),
  }
  g.__teosFxCache = { fx, fetchedAtMs: Date.now() }
  return fx
}

export async function getMarketPricesSnapshot(forceRefresh = false): Promise<MarketPricesPayload> {
  const now = Date.now()
  if (forceRefresh) {
    g.__teosMarketPricesCache = null
    g.__teosFxCache = null
  }
  const cached = g.__teosMarketPricesCache
  if (!forceRefresh && cached && cached.payload.pi.price !== null && now - cached.fetchedAtMs < CACHE_TTL_MS) {
    const ageSec = Math.max(0, Math.round((now - cached.fetchedAtMs) / 1000))
    return {
      ...cached.payload,
      status: "CACHED",
      mode: "Server",
      cacheAgeSeconds: ageSec,
      latencyMs: 0,
    }
  }

  const totalStart = Date.now()
  const attempts: ProviderAttempt[] = []
  const updatedAt = new Date().toISOString()

  const cgHeaders: Record<string, string> = {}
  if (process.env.COINGECKO_API_KEY?.trim()) {
    cgHeaders["x-cg-demo-api-key"] = process.env.COINGECKO_API_KEY.trim()
  }

  // 1. CoinGecko primary + Live USD Fiat FX in parallel (no added critical-path latency)
  const cgIds = "pi-network,pax-gold,bitcoin,ethereum,tether,solana,ripple,the-open-network"
  const cgUrl = `https://api.coingecko.com/api/v3/simple/price?ids=${cgIds}&vs_currencies=usd&include_24hr_change=true`
  const [cgRes, fxQuote] = await Promise.all([
    fetchProviderJson("CoinGecko", cgUrl, cgHeaders, 3000),
    fetchRealUsdFxRates(attempts),
  ])
  attempts.push(cgRes.attempt)
  const cgData = cgRes.data as Record<string, { usd?: number; usd_24h_change?: number }> | null

  let piPrice: number | null =
    typeof cgData?.["pi-network"]?.usd === "number" && cgData["pi-network"].usd > 0
      ? cgData["pi-network"].usd
      : null
  let piChg: number | null =
    typeof cgData?.["pi-network"]?.usd_24h_change === "number"
      ? Number(cgData["pi-network"].usd_24h_change.toFixed(2))
      : null
  let piSource = piPrice !== null ? "CoinGecko" : "Offline"

  // 2. OKX Public fallback for Pi (NO Binance for Pi)
  if (piPrice === null) {
    const okxRes = await fetchProviderJson(
      "OKX Public",
      "https://www.okx.com/api/v5/market/ticker?instId=PI-USDT",
      {},
      2200,
    )
    attempts.push(okxRes.attempt)
    const row = okxRes.data?.code === "0" ? okxRes.data?.data?.[0] : null
    const last = row?.last ? Number(row.last) : NaN
    const open = row?.open24h ? Number(row.open24h) : NaN
    if (Number.isFinite(last) && last > 0) {
      piPrice = last
      piChg = Number.isFinite(open) && open > 0 ? Number((((last - open) / open) * 100).toFixed(2)) : null
      piSource = "OKX"
    }
  }

  // 3. Gate.io Public fallback for Pi (NO Binance for Pi)
  if (piPrice === null) {
    const gateRes = await fetchProviderJson(
      "Gate.io Public",
      "https://api.gateio.ws/api/v4/spot/tickers?currency_pair=PI_USDT",
      {},
      2200,
    )
    attempts.push(gateRes.attempt)
    const row = Array.isArray(gateRes.data) ? gateRes.data[0] : null
    const last = row?.last ? Number(row.last) : NaN
    const chg = row?.change_percentage ? Number(row.change_percentage) : NaN
    if (Number.isFinite(last) && last > 0) {
      piPrice = last
      piChg = Number.isFinite(chg) ? Number(chg.toFixed(2)) : null
      piSource = "Gate.io Public"
    }
  }

  // 4. CoinGecko retry specifically for PAXG if CoinGecko step 1 failed
  let paxgPrice: number | null =
    typeof cgData?.["pax-gold"]?.usd === "number" && cgData["pax-gold"].usd > 0
      ? cgData["pax-gold"].usd
      : null
  let paxgChg: number | null =
    typeof cgData?.["pax-gold"]?.usd_24h_change === "number"
      ? Number(cgData["pax-gold"].usd_24h_change.toFixed(2))
      : null
  let paxgSource = paxgPrice !== null ? "CoinGecko" : "Offline"

  if (paxgPrice === null) {
    const cgPaxgRes = await fetchProviderJson(
      "CoinGecko PAXG Retry",
      "https://api.coingecko.com/api/v3/simple/price?ids=pax-gold&vs_currencies=usd&include_24hr_change=true",
      cgHeaders,
      2200,
    )
    attempts.push(cgPaxgRes.attempt)
    const pData = cgPaxgRes.data?.["pax-gold"]
    if (typeof pData?.usd === "number" && pData.usd > 0) {
      paxgPrice = pData.usd
      paxgChg = typeof pData.usd_24h_change === "number" ? Number(pData.usd_24h_change.toFixed(2)) : null
      paxgSource = "CoinGecko"
    }
  }

  const pickCg = (id: string): AssetPriceQuote => {
    const entry = cgData?.[id]
    const price = typeof entry?.usd === "number" && entry.usd > 0 ? entry.usd : null
    const chg =
      typeof entry?.usd_24h_change === "number" ? Number(entry.usd_24h_change.toFixed(2)) : null
    return {
      price,
      change24hPct: chg,
      source: price !== null ? "CoinGecko" : "Offline",
      updatedAt,
    }
  }

  const btc = pickCg("bitcoin")
  const eth = pickCg("ethereum")
  const usdt = pickCg("tether")
  const sol = pickCg("solana")
  const xrp = pickCg("ripple")
  const ton = pickCg("the-open-network")

  // Optional OKX fallback for BTC / ETH / PAXG if CoinGecko returned null (rate limit)
  if (btc.price === null || eth.price === null || paxgPrice === null) {
    const fallbacks: Array<{ instId: string; apply: (last: number, chg: number | null) => void }> = []
    if (btc.price === null) {
      fallbacks.push({
        instId: "BTC-USDT",
        apply: (last, chg) => {
          btc.price = last
          btc.change24hPct = chg
          btc.source = "OKX Public"
        },
      })
    }
    if (eth.price === null) {
      fallbacks.push({
        instId: "ETH-USDT",
        apply: (last, chg) => {
          eth.price = last
          eth.change24hPct = chg
          eth.source = "OKX Public"
        },
      })
    }
    if (paxgPrice === null) {
      fallbacks.push({
        instId: "PAXG-USDT",
        apply: (last, chg) => {
          paxgPrice = last
          paxgChg = chg
          paxgSource = "OKX Public"
        },
      })
    }

    await Promise.all(
      fallbacks.map(async (fb) => {
        const res = await fetchProviderJson(
          `OKX-${fb.instId}`,
          `https://www.okx.com/api/v5/market/ticker?instId=${fb.instId}`,
          {},
          3500,
        )
        attempts.push(res.attempt)
        const row = res.data?.code === "0" ? res.data?.data?.[0] : null
        const last = row?.last ? Number(row.last) : NaN
        const open = row?.open24h ? Number(row.open24h) : NaN
        if (Number.isFinite(last) && last > 0) {
          const chg = Number.isFinite(open) && open > 0 ? Number((((last - open) / open) * 100).toFixed(2)) : null
          fb.apply(last, chg)
        }
      }),
    )
  }

  // Optional Yahoo Finance stocks (1.5s timeout so it never stalls /api/market/prices)
  const stockSymbols = [
    { symbol: "AAPL", name: "Apple Inc." },
    { symbol: "TSLA", name: "Tesla Inc." },
    { symbol: "NVDA", name: "NVIDIA Corp." },
    { symbol: "AMZN", name: "Amazon.com Inc." },
    { symbol: "GOOGL", name: "Alphabet Inc." },
    { symbol: "MSFT", name: "Microsoft Corp." },
  ]
  const stocksRaw = await Promise.all(
    stockSymbols.map(async (st) => {
      const yRes = await fetchProviderJson(
        `Yahoo-${st.symbol}`,
        `https://query1.finance.yahoo.com/v8/finance/chart/${st.symbol}?interval=1d&range=2d`,
        {},
        1500,
      )
      const meta = yRes.data?.chart?.result?.[0]?.meta
      const price = typeof meta?.regularMarketPrice === "number" ? meta.regularMarketPrice : null
      const prevClose = typeof meta?.chartPreviousClose === "number" ? meta.chartPreviousClose : null
      const chg =
        price !== null && prevClose && prevClose > 0
          ? Number((((price - prevClose) / prevClose) * 100).toFixed(2))
          : null
      return {
        symbol: st.symbol,
        name: st.name,
        usdPrice: price,
        change24hPct: chg,
        piPrice:
          price !== null && piPrice !== null && piPrice > 0 ? Number((price / piPrice).toFixed(2)) : null,
        source: price !== null ? "Yahoo Finance" : "Unavailable",
      }
    }),
  )

  const goldUsdPerOz = paxgPrice
  const goldUsdPerGram = goldUsdPerOz !== null ? Number((goldUsdPerOz / 31.1035).toFixed(2)) : null
  const goldPiPerGram =
    goldUsdPerGram !== null && piPrice !== null && piPrice > 0
      ? Number((goldUsdPerGram / piPrice).toFixed(2))
      : null

  const piQuote: AssetPriceQuote = {
    price: piPrice,
    change24hPct: piChg,
    source: piSource,
    updatedAt,
  }
  const paxgQuote: PaxgPriceQuote = {
    price: paxgPrice,
    pricePerGram: goldUsdPerGram,
    piPerGram: goldPiPerGram,
    change24hPct: paxgChg,
    source: paxgSource,
    updatedAt,
  }

  const toLiveAsset = (symbol: string, name: string, q: AssetPriceQuote): LiveAssetQuote => ({
    symbol,
    name,
    usdPrice: q.price,
    change24hPct: q.change24hPct,
    piPrice: q.price !== null && piPrice !== null && piPrice > 0 ? Number((q.price / piPrice).toFixed(4)) : null,
    source: q.source,
  })

  const crypto: LiveAssetQuote[] = [
    {
      symbol: "PI",
      name: "Pi Network",
      usdPrice: piPrice,
      change24hPct: piChg,
      piPrice: piPrice !== null ? 1 : null,
      source: piSource,
    },
    toLiveAsset("USDT", "Tether USD", usdt),
    toLiveAsset("BTC", "Bitcoin", btc),
    toLiveAsset("ETH", "Ethereum", eth),
    toLiveAsset("SOL", "Solana", sol),
    toLiveAsset("XRP", "Ripple XRP", xrp),
    toLiveAsset("TON", "Toncoin", ton),
  ]

  const isLive = piPrice !== null
  const status: "LIVE" | "CACHED" | "OFFLINE" = isLive ? "LIVE" : "OFFLINE"
  const latencyMs = Date.now() - totalStart

  const payload: MarketPricesPayload = {
    pi: piQuote,
    paxg: paxgQuote,
    btc,
    eth,
    usdt,
    fx: fxQuote,
    status,
    mode: isLive ? "Server" : "Offline",
    cacheAgeSeconds: 0,
    latencyMs,
    updatedAt,
    available: piPrice !== null,
    piUsd: piPrice,
    piChange24hPct: piChg,
    piSource,
    goldUsdPerOz,
    goldUsdPerGram,
    goldPiPerGram,
    goldSource: paxgSource,
    crypto,
    stocks: stocksRaw,
    debug: {
      attempts,
      checkedAt: updatedAt,
      cacheTtlSeconds: CACHE_TTL_MS / 1000,
    },
    ...(status === "OFFLINE" ? { error: "Offline - Tap to Retry" } : {}),
  }

  // NEVER cache failed responses; ONLY cache successful responses with a live Pi price for 30s
  if (isLive && piPrice !== null) {
    g.__teosMarketPricesCache = {
      payload,
      fetchedAtMs: Date.now(),
    }
  } else {
    g.__teosMarketPricesCache = null
  }

  return payload
}
