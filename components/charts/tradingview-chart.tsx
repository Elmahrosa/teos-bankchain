"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useTheme } from "next-themes"
import { CandlestickSeries, ColorType, createChart, type UTCTimestamp } from "lightweight-charts"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { AlertCircle, RefreshCw } from "lucide-react"
import type { OhlcBar } from "@/app/api/market/candles/route"

interface TradingViewChartProps {
  symbol: string
  height?: number
  title?: string
}

const COINGECKO_COIN_IDS: Record<string, string> = {
  PI: "pi-network",
  PIUSDT: "pi-network",
  "PI/USDT": "pi-network",
  BTC: "bitcoin",
  BTCUSDT: "bitcoin",
  ETH: "ethereum",
  ETHUSDT: "ethereum",
  GOLD: "pax-gold",
  XAU: "pax-gold",
  PAXG: "pax-gold",
  SOL: "solana",
  XRP: "ripple",
}

export function TradingViewChart({ symbol, height = 280, title }: TradingViewChartProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const { resolvedTheme } = useTheme()
  const [days, setDays] = useState<7 | 14 | 30>(14)
  const [bars, setBars] = useState<OhlcBar[]>([])
  const [source, setSource] = useState<string>("")
  const [mode, setMode] = useState<"Server" | "Client Fallback" | "Offline">("Server")
  const [updatedAt, setUpdatedAt] = useState<string>("")
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const loadCandles = useCallback(async () => {
    setLoading(true)
    setError(null)
    const upper = symbol.toUpperCase().trim()

    // Mode A: Server route with 8s timeout
    const serverCtrl = new AbortController()
    const serverTimer = setTimeout(() => serverCtrl.abort(), 8000)
    try {
      const res = await fetch(
        `/api/market/candles?symbol=${encodeURIComponent(upper)}&days=${days}`,
        { cache: "no-store", signal: serverCtrl.signal },
      )
      const data = await res.json().catch(() => null)
      if (res.ok && Array.isArray(data?.bars) && data.bars.length > 0) {
        setBars(data.bars)
        setSource(data.source || "Market Oracle")
        setMode("Server")
        setUpdatedAt(data.updatedAt || new Date().toISOString())
        setLoading(false)
        return
      }
    } catch {
      // Fall through to Mode B Client Fallback
    } finally {
      clearTimeout(serverTimer)
    }

    // Mode B: Direct browser CoinGecko OHLC fallback for crypto & gold
    const cgId = COINGECKO_COIN_IDS[upper]
    if (cgId) {
      const cgCtrl = new AbortController()
      const cgTimer = setTimeout(() => cgCtrl.abort(), 6000)
      try {
        const cgRes = await fetch(
          `https://api.coingecko.com/api/v3/coins/${cgId}/ohlc?vs_currency=usd&days=${days}`,
          { cache: "no-store", signal: cgCtrl.signal },
        )
        const cgRows = cgRes.ok ? await cgRes.json() : null
        if (Array.isArray(cgRows) && cgRows.length > 0) {
          const parsedBars: OhlcBar[] = cgRows.map((row: number[]) => ({
            time: Math.floor(Number(row[0]) / 1000),
            open: Number(row[1]),
            high: Number(row[2]),
            low: Number(row[3]),
            close: Number(row[4]),
          }))
          setBars(parsedBars)
          setSource("CoinGecko")
          setMode("Client Fallback")
          setUpdatedAt(new Date().toISOString())
          setLoading(false)
          return
        }
      } catch {
        // Offline below
      } finally {
        clearTimeout(cgTimer)
      }
    }

    setBars([])
    setSource("Offline")
    setMode("Offline")
    setUpdatedAt(new Date().toISOString())
    setError(`Live OHLCV feed unavailable for ${symbol}.`)
    setLoading(false)
  }, [symbol, days])

  useEffect(() => {
    loadCandles()
    const timer = setInterval(loadCandles, 30_000)
    return () => clearInterval(timer)
  }, [loadCandles])

  const stats = useMemo(() => {
    if (bars.length === 0) return null
    const first = bars[0]
    const last = bars[bars.length - 1]
    const high = Math.max(...bars.map((b) => b.high))
    const low = Math.min(...bars.map((b) => b.low))
    const chgPct = first.open > 0 ? ((last.close - first.open) / first.open) * 100 : 0
    return {
      close: last.close,
      high,
      low,
      chgPct,
    }
  }, [bars])

  useEffect(() => {
    const el = containerRef.current
    if (!el || bars.length === 0) return

    const isDark = resolvedTheme === "dark"
    const chart = createChart(el, {
      width: el.clientWidth || 600,
      height,
      layout: {
        background: { type: ColorType.Solid, color: isDark ? "#0f172a" : "#ffffff" },
        textColor: isDark ? "#cbd5e1" : "#334155",
      },
      grid: {
        vertLines: { color: isDark ? "rgba(148,163,184,0.12)" : "rgba(15,23,42,0.06)" },
        horzLines: { color: isDark ? "rgba(148,163,184,0.12)" : "rgba(15,23,42,0.06)" },
      },
      timeScale: {
        borderColor: isDark ? "#334155" : "#e2e8f0",
        timeVisible: true,
      },
      rightPriceScale: {
        borderColor: isDark ? "#334155" : "#e2e8f0",
      },
    })

    const series = chart.addSeries(CandlestickSeries, {
      upColor: "#10B981",
      downColor: "#EF4444",
      borderVisible: false,
      wickUpColor: "#10B981",
      wickDownColor: "#EF4444",
    })

    const deduped = Array.from(
      new Map(
        bars.map((b) => [
          b.time,
          {
            time: b.time as UTCTimestamp,
            open: b.open,
            high: b.high,
            low: b.low,
            close: b.close,
          },
        ]),
      ).values(),
    ).sort((a, b) => Number(a.time) - Number(b.time))

    series.setData(deduped)
    chart.timeScale().fitContent()

    const observer = new ResizeObserver(() => {
      if (containerRef.current) {
        chart.applyOptions({ width: containerRef.current.clientWidth })
      }
    })
    observer.observe(el)

    return () => {
      observer.disconnect()
      chart.remove()
    }
  }, [bars, height, resolvedTheme])

  const formatPx = (v: number) => (v < 1 ? `$${v.toFixed(4)}` : `$${v.toLocaleString(undefined, { maximumFractionDigits: 2 })}`)

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold text-sm">{title || `${symbol} Live Candlestick (TradingView)`}</span>
          {source && (
            <Badge variant="outline" className="text-[11px]">
              Source: {source} | Mode: {mode}
            </Badge>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-muted-foreground">
          {([7, 14, 30] as const).map((d) => (
            <Button
              key={d}
              type="button"
              variant={days === d ? "default" : "ghost"}
              size="sm"
              className={`h-7 px-2 text-[11px] ${days === d ? "bg-primary text-primary-foreground" : ""}`}
              onClick={() => setDays(d)}
            >
              {d}D
            </Button>
          ))}
          {updatedAt && (
            <span className="ml-1">
              {new Date(updatedAt).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
                hour12: false,
              })}
            </span>
          )}
          <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={loadCandles} disabled={loading}>
            <RefreshCw className={`w-3 h-3 mr-1 ${loading ? "animate-spin" : ""}`} />
            Retry
          </Button>
        </div>
      </div>

      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] tabular-nums">
          <div className="rounded-lg border bg-muted/20 px-2.5 py-1.5">
            <span className="text-muted-foreground block">Latest Close</span>
            <span className="font-bold">{formatPx(stats.close)}</span>
          </div>
          <div className="rounded-lg border bg-muted/20 px-2.5 py-1.5">
            <span className="text-muted-foreground block">{days}D High</span>
            <span className="font-bold text-emerald-600 dark:text-emerald-400">{formatPx(stats.high)}</span>
          </div>
          <div className="rounded-lg border bg-muted/20 px-2.5 py-1.5">
            <span className="text-muted-foreground block">{days}D Low</span>
            <span className="font-bold text-rose-600 dark:text-rose-400">{formatPx(stats.low)}</span>
          </div>
          <div className="rounded-lg border bg-muted/20 px-2.5 py-1.5">
            <span className="text-muted-foreground block">{days}D Change</span>
            <span className={`font-bold ${stats.chgPct >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
              {stats.chgPct >= 0 ? "+" : ""}
              {stats.chgPct.toFixed(2)}%
            </span>
          </div>
        </div>
      )}

      {error ? (
        <div
          className="rounded-xl border border-dashed border-border bg-muted/20 flex flex-col items-center justify-center gap-2 p-6 text-center text-xs text-muted-foreground"
          style={{ height }}
        >
          <AlertCircle className="w-5 h-5 text-amber-500" />
          <p className="font-medium text-foreground">{error}</p>
          <p>Source: Offline — only verified real API feeds are rendered (synthetic charts disabled).</p>
          <Button size="sm" variant="outline" onClick={loadCandles} className="min-h-10">
            Retry Live Feed
          </Button>
        </div>
      ) : loading && bars.length === 0 ? (
        <div
          className="rounded-xl border bg-muted/20 flex items-center justify-center text-xs text-muted-foreground"
          style={{ height }}
        >
          Loading real TradingView market data for {symbol}...
        </div>
      ) : (
        <div ref={containerRef} className="w-full rounded-xl overflow-hidden border border-border" style={{ height }} />
      )}
    </div>
  )
}
