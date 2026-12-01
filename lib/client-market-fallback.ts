import type {
  AssetPriceQuote,
  FxRatesQuote,
  LiveAssetQuote,
  MarketPricesPayload,
  PaxgPriceQuote,
  ProviderAttempt,
} from "@/lib/server-market-prices"

export type MarketFeedMode = "Server" | "Client Fallback" | "Offline"

export interface MarketFeedDiagnostics {
  mode: MarketFeedMode
  lastStatusCode: number
  latencyMs: number
  serverLatencyMs: number
  lastError: string | null
  lastSuccessTime: string | null
  feedStatus: "LIVE" | "CACHED" | "OFFLINE"
  rawJson: string
  attempts: ProviderAttempt[]
  checkedAt: string
}

export const MARKET_SERVER_TIMEOUT_MS = 8000
export const MARKET_CLIENT_CACHE_TTL_MS = 30_000

const COINGECKO_CLIENT_URL =
  "https://api.coingecko.com/api/v3/simple/price?ids=pi-network,pax-gold,bitcoin,ethereum,tether&vs_currencies=usd&include_24hr_change=true"
const OKX_API_PI_URL = "https://api.okx.com/api/v5/market/ticker?instId=PI-USDT"
const OKX_WWW_PI_URL = "https://www.okx.com/api/v5/market/ticker?instId=PI-USDT"
const FX_CLIENT_URL = "https://open.er-api.com/v6/latest/USD"

interface ClientCacheEntry {
  payload: MarketPricesPayload
  diagnostics: MarketFeedDiagnostics
  fetchedAtMs: number
}

const g = globalThis as typeof globalThis & {
  __teosClientMarketCache?: ClientCacheEntry | null
  __teosLastSuccessTime?: string | null
}

export function clearClientMarketCache(): void {
  g.__teosClientMarketCache = null
}

export function getLastMarketSuccessTime(): string | null {
  return g.__teosLastSuccessTime ?? null
}

async function fetchWithTimeout(
  url: string,
  timeoutMs: number,
  providerLabel: string,
): Promise<{ ok: boolean; status: number; data: any; rawText: string; latencyMs: number; error: string | null }> {
  const start = Date.now()
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      cache: "no-store",
      headers: { Accept: "application/json" },
    })
    const latencyMs = Date.now() - start
    const rawText = await res.text()
    if (!res.ok) {
      const error = `${providerLabel} HTTP ${res.status}: ${rawText.slice(0, 120) || res.statusText}`
      return { ok: false, status: res.status, data: null, rawText, latencyMs, error }
    }
    try {
      const data = JSON.parse(rawText)
      return { ok: true, status: res.status, data, rawText, latencyMs, error: null }
    } catch {
      return {
        ok: false,
        status: res.status,
        data: null,
        rawText,
        latencyMs,
        error: `${providerLabel} returned invalid JSON`,
      }
    }
  } catch (err) {
    const latencyMs = Date.now() - start
    const isAbort = err instanceof Error && err.name === "AbortError"
    const error = isAbort
      ? `${providerLabel} timeout (>${timeoutMs}ms)`
      : `${providerLabel}: ${err instanceof Error ? err.message : "Network error"}`
    return { ok: false, status: 0, data: null, rawText: "", latencyMs, error }
  } finally {
    clearTimeout(timer)
  }
}

export async function fetchDualModeMarketPrices(options?: {
  force?: boolean
  serverTimeoutMs?: number
  clientTimeoutMs?: number
}): Promise<{ payload: MarketPricesPayload; diagnostics: MarketFeedDiagnostics }> {
  const force = Boolean(options?.force)
  const serverTimeoutMs = options?.serverTimeoutMs ?? MARKET_SERVER_TIMEOUT_MS
  const clientTimeoutMs = options?.clientTimeoutMs ?? 5500

  if (force) {
    clearClientMarketCache()
  }

  const now = Date.now()
  const cached = g.__teosClientMarketCache
  if (!force && cached && cached.payload.pi?.price !== null && now - cached.fetchedAtMs < MARKET_CLIENT_CACHE_TTL_MS) {
    const ageSec = Math.max(0, Math.round((now - cached.fetchedAtMs) / 1000))
    const cachedPayload: MarketPricesPayload = {
      ...cached.payload,
      status: "CACHED",
      cacheAgeSeconds: ageSec,
    }
    return {
      payload: cachedPayload,
      diagnostics: {
        ...cached.diagnostics,
        feedStatus: "CACHED",
        latencyMs: 0,
        checkedAt: new Date().toISOString(),
      },
    }
  }

  const overallStart = Date.now()
  const errors: string[] = []
  const attempts: ProviderAttempt[] = []
  let lastStatusCode = 0

  // MODE A: Server route /api/market/prices (bounded at 8s max timeout)
  const serverUrl = force ? `/api/market/prices?refresh=1&t=${Date.now()}` : "/api/market/prices"
  const serverRes = await fetchWithTimeout(serverUrl, serverTimeoutMs, "Server /api/market/prices")
  lastStatusCode = serverRes.status

  if (serverRes.ok && serverRes.data) {
    const serverData = serverRes.data as MarketPricesPayload
    if (Array.isArray(serverData.debug?.attempts)) {
      attempts.push(...serverData.debug.attempts)
    } else {
      attempts.push({
        provider: "Server /api/market/prices",
        url: serverUrl,
        ok: true,
        httpStatus: serverRes.status,
        latencyMs: serverRes.latencyMs,
        error: null,
      })
    }

    if (serverData.status !== "OFFLINE" && serverData.pi?.price !== null && serverData.pi?.price !== undefined) {
      const successAt = serverData.updatedAt || new Date().toISOString()
      g.__teosLastSuccessTime = successAt
      const normalizedPayload: MarketPricesPayload = {
        ...serverData,
        mode: "Server",
        latencyMs: serverData.latencyMs || serverRes.latencyMs,
      }
      const diagnostics: MarketFeedDiagnostics = {
        mode: "Server",
        lastStatusCode: serverRes.status,
        latencyMs: serverRes.latencyMs,
        serverLatencyMs: serverData.latencyMs || serverRes.latencyMs,
        lastError: null,
        lastSuccessTime: successAt,
        feedStatus: normalizedPayload.status,
        rawJson: JSON.stringify(normalizedPayload, null, 2),
        attempts,
        checkedAt: new Date().toISOString(),
      }
      // Only cache successful responses for 30s
      g.__teosClientMarketCache = {
        payload: normalizedPayload,
        diagnostics,
        fetchedAtMs: Date.now(),
      }
      return { payload: normalizedPayload, diagnostics }
    }

    const serverErr = serverData.error || "Server returned OFFLINE (no Pi price)"
    errors.push(serverErr)
  } else if (serverRes.error) {
    errors.push(serverRes.error)
    attempts.push({
      provider: "Server /api/market/prices",
      url: serverUrl,
      ok: false,
      httpStatus: serverRes.status || null,
      latencyMs: serverRes.latencyMs,
      error: serverRes.error,
    })
  }

  // MODE B: Client Fallback (CoinGecko direct -> OKX PI-USDT direct)
  const updatedAt = new Date().toISOString()
  let piPrice: number | null = null
  let piChg: number | null = null
  let piSource = "Offline"

  let paxgPrice: number | null = null
  let paxgChg: number | null = null
  let paxgSource = "Offline"

  let btcPrice: number | null = null
  let btcChg: number | null = null
  let ethPrice: number | null = null
  let ethChg: number | null = null
  let usdtPrice: number | null = null
  let usdtChg: number | null = null

  const [cgRes, fxRes] = await Promise.all([
    fetchWithTimeout(COINGECKO_CLIENT_URL, clientTimeoutMs, "Client CoinGecko"),
    fetchWithTimeout(FX_CLIENT_URL, Math.min(clientTimeoutMs, 3500), "Client ExchangeRate-API"),
  ])
  lastStatusCode = cgRes.status || lastStatusCode
  attempts.push({
    provider: "Client CoinGecko",
    url: COINGECKO_CLIENT_URL,
    ok: cgRes.ok,
    httpStatus: cgRes.status || null,
    latencyMs: cgRes.latencyMs,
    error: cgRes.error,
  })
  attempts.push({
    provider: "Client ExchangeRate-API",
    url: FX_CLIENT_URL,
    ok: fxRes.ok,
    httpStatus: fxRes.status || null,
    latencyMs: fxRes.latencyMs,
    error: fxRes.error,
  })

  let clientFx: FxRatesQuote | null = null
  const rawFxRates = fxRes.ok ? (fxRes.data?.rates as Record<string, number> | undefined) : undefined
  if (rawFxRates && typeof rawFxRates.IDR === "number" && typeof rawFxRates.EGP === "number") {
    clientFx = {
      base: "USD",
      rates: {
        USD: 1,
        IDR: rawFxRates.IDR,
        EGP: rawFxRates.EGP,
        NGN: rawFxRates.NGN,
        PHP: rawFxRates.PHP,
        SAR: rawFxRates.SAR,
        EUR: rawFxRates.EUR,
        AED: rawFxRates.AED,
      },
      source: "ExchangeRate-API",
      updatedAt,
    }
  }

  if (cgRes.ok && cgRes.data) {
    const cg = cgRes.data as Record<string, { usd?: number; usd_24h_change?: number }>
    if (typeof cg["pi-network"]?.usd === "number" && cg["pi-network"].usd > 0) {
      piPrice = cg["pi-network"].usd
      piChg =
        typeof cg["pi-network"].usd_24h_change === "number"
          ? Number(cg["pi-network"].usd_24h_change.toFixed(2))
          : null
      piSource = "CoinGecko"
    }
    if (typeof cg["pax-gold"]?.usd === "number" && cg["pax-gold"].usd > 0) {
      paxgPrice = cg["pax-gold"].usd
      paxgChg =
        typeof cg["pax-gold"].usd_24h_change === "number"
          ? Number(cg["pax-gold"].usd_24h_change.toFixed(2))
          : null
      paxgSource = "CoinGecko"
    }
    if (typeof cg.bitcoin?.usd === "number" && cg.bitcoin.usd > 0) {
      btcPrice = cg.bitcoin.usd
      btcChg = typeof cg.bitcoin.usd_24h_change === "number" ? Number(cg.bitcoin.usd_24h_change.toFixed(2)) : null
    }
    if (typeof cg.ethereum?.usd === "number" && cg.ethereum.usd > 0) {
      ethPrice = cg.ethereum.usd
      ethChg = typeof cg.ethereum.usd_24h_change === "number" ? Number(cg.ethereum.usd_24h_change.toFixed(2)) : null
    }
    if (typeof cg.tether?.usd === "number" && cg.tether.usd > 0) {
      usdtPrice = cg.tether.usd
      usdtChg = typeof cg.tether.usd_24h_change === "number" ? Number(cg.tether.usd_24h_change.toFixed(2)) : null
    }
  } else if (cgRes.error) {
    errors.push(cgRes.error)
  }

  // Fallback to OKX for Pi if CoinGecko failed or returned null
  if (piPrice === null) {
    for (const okxUrl of [OKX_API_PI_URL, OKX_WWW_PI_URL]) {
      const okxRes = await fetchWithTimeout(okxUrl, Math.min(clientTimeoutMs, 3500), "Client OKX")
      lastStatusCode = okxRes.status || lastStatusCode
      attempts.push({
        provider: okxUrl.includes("api.okx.com") ? "Client OKX (api)" : "Client OKX (www)",
        url: okxUrl,
        ok: okxRes.ok,
        httpStatus: okxRes.status || null,
        latencyMs: okxRes.latencyMs,
        error: okxRes.error,
      })
      if (okxRes.ok && okxRes.data?.code === "0") {
        const row = okxRes.data?.data?.[0]
        const last = row?.last ? Number(row.last) : NaN
        const open = row?.open24h ? Number(row.open24h) : NaN
        if (Number.isFinite(last) && last > 0) {
          piPrice = last
          piChg = Number.isFinite(open) && open > 0 ? Number((((last - open) / open) * 100).toFixed(2)) : null
          piSource = "OKX"
          break
        }
      } else if (okxRes.error) {
        errors.push(okxRes.error)
      }
    }
  }

  const totalLatencyMs = Date.now() - overallStart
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
  const btcQuote: AssetPriceQuote = {
    price: btcPrice,
    change24hPct: btcChg,
    source: btcPrice !== null ? "CoinGecko" : "Offline",
    updatedAt,
  }
  const ethQuote: AssetPriceQuote = {
    price: ethPrice,
    change24hPct: ethChg,
    source: ethPrice !== null ? "CoinGecko" : "Offline",
    updatedAt,
  }
  const usdtQuote: AssetPriceQuote = {
    price: usdtPrice,
    change24hPct: usdtChg,
    source: usdtPrice !== null ? "CoinGecko" : "Offline",
    updatedAt,
  }

  const toAsset = (symbol: string, name: string, q: AssetPriceQuote): LiveAssetQuote => ({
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
    toAsset("USDT", "Tether USD", usdtQuote),
    toAsset("BTC", "Bitcoin", btcQuote),
    toAsset("ETH", "Ethereum", ethQuote),
  ]

  const isSuccess = piPrice !== null
  const mode: MarketFeedMode = isSuccess ? "Client Fallback" : "Offline"
  const status: "LIVE" | "OFFLINE" = isSuccess ? "LIVE" : "OFFLINE"

  if (isSuccess) {
    g.__teosLastSuccessTime = updatedAt
  }

  const payload: MarketPricesPayload = {
    pi: piQuote,
    paxg: paxgQuote,
    btc: btcQuote,
    eth: ethQuote,
    usdt: usdtQuote,
    fx: clientFx,
    status,
    mode,
    cacheAgeSeconds: 0,
    latencyMs: totalLatencyMs,
    updatedAt,
    available: isSuccess,
    piUsd: piPrice,
    piChange24hPct: piChg,
    piSource,
    goldUsdPerOz,
    goldUsdPerGram,
    goldPiPerGram,
    goldSource: paxgSource,
    crypto,
    stocks: [],
    debug: {
      attempts,
      checkedAt: updatedAt,
      cacheTtlSeconds: MARKET_CLIENT_CACHE_TTL_MS / 1000,
    },
    ...(isSuccess ? {} : { error: "Unavailable - Retry" }),
  }

  const lastError = errors.length > 0 ? errors.join(" | ") : isSuccess ? null : "All providers offline"
  const diagnostics: MarketFeedDiagnostics = {
    mode,
    lastStatusCode,
    latencyMs: totalLatencyMs,
    serverLatencyMs: serverRes.latencyMs,
    lastError,
    lastSuccessTime: g.__teosLastSuccessTime ?? null,
    feedStatus: status,
    rawJson: JSON.stringify(payload, null, 2),
    attempts,
    checkedAt: updatedAt,
  }

  // NEVER cache failed requests! ONLY cache successful responses for 30s
  if (isSuccess) {
    g.__teosClientMarketCache = {
      payload,
      diagnostics,
      fetchedAtMs: Date.now(),
    }
  } else {
    clearClientMarketCache()
  }

  return { payload, diagnostics }
}
