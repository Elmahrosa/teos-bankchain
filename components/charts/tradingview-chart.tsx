"use client"

import { useCallback, useEffect, useRef, useState } from "react"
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

export function TradingViewChart({ symbol, height = 280, title }: TradingViewChartProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const { resolvedTheme } = useTheme()
  const [bars, setBars] = useState<OhlcBar[]>([])
  const [source, setSource] = useState<string>("")
  const [updatedAt, setUpdatedAt] = useState<string>("")
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const loadCandles = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`/api/market/candles?symbol=${encodeURIComponent(symbol)}`, {
        cache: "no-store",
      })
      const data = await res.json()
      if (!res.ok || !Array.isArray(data?.bars) || data.bars.length === 0) {
        setBars([])
        setSource(data?.source || "Unavailable")
        setUpdatedAt(data?.updatedAt || new Date().toISOString())
        setError(data?.error || `No real OHLCV candle data returned for ${symbol}.`)
        return
      }
      setBars(data.bars)
      setSource(data.source || "Market Oracle")
      setUpdatedAt(data.updatedAt || new Date().toISOString())
    } catch {
      setBars([])
      setError(`Unable to reach live market chart feed for ${symbol}.`)
    } finally {
      setLoading(false)
    }
  }, [symbol])

  useEffect(() => {
    loadCandles()
    const timer = setInterval(loadCandles, 30_000)
    return () => clearInterval(timer)
  }, [loadCandles])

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

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-sm">{title || `${symbol} Live Candlestick (TradingView)`}</span>
          {source && (
            <Badge variant="outline" className="text-[11px]">
              Source: {source}
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-2 text-muted-foreground">
          {updatedAt && <span>Updated {new Date(updatedAt).toLocaleTimeString()}</span>}
          <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={loadCandles} disabled={loading}>
            <RefreshCw className={`w-3 h-3 mr-1 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>
      </div>

      {error ? (
        <div
          className="rounded-xl border border-dashed border-border bg-muted/20 flex flex-col items-center justify-center gap-2 p-6 text-center text-xs text-muted-foreground"
          style={{ height }}
        >
          <AlertCircle className="w-5 h-5 text-amber-500" />
          <p className="font-medium text-foreground">{error}</p>
          <p>Only verified real API feeds are rendered — synthetic random charts are disabled.</p>
          <Button size="sm" variant="outline" onClick={loadCandles}>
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
