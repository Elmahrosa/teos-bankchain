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

async function fetchJson(url: string, timeoutMs = 5000) {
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

export async function GET(request: NextRequest) {
  const symbol = (request.nextUrl.searchParams.get("symbol") || "PI").toUpperCase().trim()

  // 1. Pi Network historical OHLC / market_chart from CoinGecko
  if (symbol === "PI" || symbol === "PIUSDT" || symbol === "PI/USDT") {
    const ohlc = await fetchJson(
      "https://api.coingecko.com/api/v3/coins/pi-network/ohlc?vs_currency=usd&days=14",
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
        source: "CoinGecko API",
        bars,
        updatedAt: new Date().toISOString(),
      })
    }
    return NextResponse.json(
      {
        symbol: "PI/USD",
        source: "CoinGecko API",
        bars: [],
        error: "Real historical candle feed temporarily unavailable.",
        updatedAt: new Date().toISOString(),
      },
      { status: 503 },
    )
  }

  // 2. Binance Public Klines for Crypto & Gold (PAXG)
  const binancePair = BINANCE_PAIRS[symbol]
  if (binancePair) {
    const klines = await fetchJson(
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
        source: "Yahoo Finance API",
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
      error: `No live candle feed returned for ${symbol}.`,
      updatedAt: new Date().toISOString(),
    },
    { status: 503 },
  )
}
