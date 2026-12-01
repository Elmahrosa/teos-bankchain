import { type NextRequest, NextResponse } from "next/server"

export interface OhlcBar {
  time: number
  open: number
  high: number
  low: number
  close: number
}

const BINANCE_PAIRS: Record<string, string> = {
  BTC: "BTCUSDT",
  BTCUSDT: "BTCUSDT",
  ETH: "ETHUSDT",
  ETHUSDT: "ETHUSDT",
  GOLD: "PAXGUSDT",
  XAU: "PAXGUSDT",
  SOL: "SOLUSDT",
  XRP: "XRPUSDT",
}

const STOCK_SYMBOLS = new Set(["AAPL", "TSLA", "NVDA", "AMZN", "GOOGL", "MSFT"])

async function fetchJson(label: string, url: string, timeoutMs = 5000) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: "application/json", "User-Agent": "TEOS-BankChain/1.0" },
      cache: "no-store",
    })
    if (!res.ok) {
      console.error(`[Candles API Error] ${label} HTTP ${res.status} (${url})`)
      return null
    }
    return await res.json()
  } catch (err) {
    console.error(`[Candles API Error] ${label} fetch failed:`, err)
    return null
  } finally {
    clearTimeout(timer)
  }
}

export async function GET(request: NextRequest) {
  const symbol = (request.nextUrl.searchParams.get("symbol") || "PI").toUpperCase().trim()
  const rawDays = Number.parseInt(request.nextUrl.searchParams.get("days") || "14", 10)
  const days = rawDays === 7 || rawDays === 30 ? rawDays : 14

  // 1. Pi Network historical OHLC from CoinGecko -> Fallback OKX -> Fallback Gate.io
  if (symbol === "PI" || symbol === "PIUSDT" || symbol === "PI/USDT") {
    const ohlc = await fetchJson(
      "CoinGecko-PI-OHLC",
      `https://api.coingecko.com/api/v3/coins/pi-network/ohlc?vs_currency=usd&days=${days}`,
    )
    if (Array.isArray(ohlc) && ohlc.length > 0) {
      const bars: OhlcBar[] = ohlc.map((row: number[]) => ({
        time: Math.floor(Number(row[0]) / 1000),
        open: Number(row[1]),
        high: Number(row[2]),
        low: Number(row[3]),
        close: Number(row[4]),
      }))
      return NextResponse.json({
        symbol: "PI/USD",
        source: "CoinGecko",
        bars,
        updatedAt: new Date().toISOString(),
      })
    }

    const okxCandles = await fetchJson(
      "OKX-PI-Candles",
      "https://www.okx.com/api/v5/market/candles?instId=PI-USDT&bar=4H&limit=60",
    )
    if (okxCandles?.code === "0" && Array.isArray(okxCandles?.data) && okxCandles.data.length > 0) {
      const bars: OhlcBar[] = okxCandles.data
        .map((c: string[]) => ({
          time: Math.floor(Number(c[0]) / 1000),
          open: Number(c[1]),
          high: Number(c[2]),
          low: Number(c[3]),
          close: Number(c[4]),
        }))
        .reverse()
      return NextResponse.json({
        symbol: "PI/USD",
        source: "OKX Public API",
        bars,
        updatedAt: new Date().toISOString(),
      })
    }

    const gateCandles = await fetchJson(
      "GateIO-PI-Candles",
      "https://api.gateio.ws/api/v4/spot/candlesticks?currency_pair=PI_USDT&interval=4h&limit=60",
    )
    if (Array.isArray(gateCandles) && gateCandles.length > 0) {
      const bars: OhlcBar[] = gateCandles.map((c: string[]) => ({
        time: Number(c[0]),
        open: Number(c[5]),
        high: Number(c[3]),
        low: Number(c[4]),
        close: Number(c[2]),
      }))
      return NextResponse.json({
        symbol: "PI/USD",
        source: "Gate.io Public API",
        bars,
        updatedAt: new Date().toISOString(),
      })
    }

    return NextResponse.json(
      {
        symbol: "PI/USD",
        source: "Unavailable",
        bars: [],
        error: "Price Unavailable - API Offline",
        updatedAt: new Date().toISOString(),
      },
      { status: 503 },
    )
  }

  // 2. Binance Public Klines for Crypto & Gold (PAXG)
  const binancePair = BINANCE_PAIRS[symbol]
  if (binancePair) {
    const klines = await fetchJson(
      `Binance-${binancePair}`,
      `https://api.binance.com/api/v3/klines?symbol=${binancePair}&interval=4h&limit=60`,
    )
    if (Array.isArray(klines) && klines.length > 0) {
      const bars: OhlcBar[] = klines.map((k: Array<string | number>) => ({
        time: Math.floor(Number(k[0]) / 1000),
        open: Number(k[1]),
        high: Number(k[2]),
        low: Number(k[3]),
        close: Number(k[4]),
      }))
      return NextResponse.json({
        symbol: binancePair,
        source: "Binance Public API",
        bars,
        updatedAt: new Date().toISOString(),
      })
    }
  }

  // 3. Yahoo Finance daily bars for US Stocks
  if (STOCK_SYMBOLS.has(symbol)) {
    const yData = await fetchJson(
      `Yahoo-${symbol}`,
      `https://query1.finance.yahoo.com/v8/finance/chart/${symbol}?interval=1d&range=1mo`,
    )
    const result = yData?.chart?.result?.[0]
    const timestamps: number[] = result?.timestamp || []
    const quote = result?.indicators?.quote?.[0] || {}
    const bars: OhlcBar[] = []
    for (let i = 0; i < timestamps.length; i++) {
      const o = quote.open?.[i]
      const h = quote.high?.[i]
      const l = quote.low?.[i]
      const c = quote.close?.[i]
      if (typeof o === "number" && typeof h === "number" && typeof l === "number" && typeof c === "number") {
        bars.push({
          time: timestamps[i],
          open: Number(o.toFixed(2)),
          high: Number(h.toFixed(2)),
          low: Number(l.toFixed(2)),
          close: Number(c.toFixed(2)),
        })
      }
    }
    if (bars.length > 0) {
      return NextResponse.json({
        symbol: `${symbol}/USD`,
        source: "Yahoo Finance",
        bars,
        updatedAt: new Date().toISOString(),
      })
    }
  }

  return NextResponse.json(
    {
      symbol,
      source: "Unavailable",
      bars: [],
      error: `Price Unavailable - API Offline (${symbol})`,
      updatedAt: new Date().toISOString(),
    },
    { status: 503 },
  )
}
