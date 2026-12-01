"use client"

import { useState } from "react"
import { useLiveMarket } from "@/hooks/use-live-market"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ArrowLeftRight, Clock, RefreshCw } from "lucide-react"

const CURRENCIES = [
  { code: "USD", label: "US Dollar", decimals: 2 },
  { code: "EGP", label: "Egyptian Pound", decimals: 2 },
  { code: "SAR", label: "Saudi Riyal", decimals: 2 },
  { code: "IDR", label: "Indonesian Rupiah", decimals: 0 },
  { code: "NGN", label: "Nigerian Naira", decimals: 0 },
  { code: "PHP", label: "Philippine Peso", decimals: 2 },
  { code: "EUR", label: "Euro", decimals: 2 },
  { code: "AED", label: "UAE Dirham", decimals: 2 },
] as const

export function PiConverterWidget() {
  const { market, marketLoading, retryMarket } = useLiveMarket()
  const [piAmount, setPiAmount] = useState("100")

  const amount = Math.max(0, Number.parseFloat(piAmount) || 0)
  const piUsd = market?.pi?.price ?? market?.piUsd ?? null
  const piSource = market?.pi?.source || market?.piSource || "Offline"
  const mode = market?.mode || (piUsd !== null ? "Server" : "Offline")
  const fxRates = market?.fx?.rates ?? null
  const fxSource = market?.fx?.source ?? null
  const updatedStr = market?.updatedAt
    ? new Date(market.updatedAt).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
      })
    : null

  const formatRateValue = (val: number, decimals: number) =>
    val.toLocaleString(undefined, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    })

  return (
    <Card className="border-primary/20">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <ArrowLeftRight className="w-4 h-4 text-[#593B8B]" />
              Live Pi Multi-Currency Converter
            </CardTitle>
            <CardDescription className="text-xs">
              100% live {piSource !== "Offline" ? `${piSource}${fxSource ? ` + ${fxSource}` : ""}` : "market"} rates — zero hardcoded FX
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            {piUsd !== null ? (
              <Badge variant="outline" className="text-[11px] gap-1">
                <Clock className="w-3 h-3 text-emerald-600" />
                Source: {piSource} | Updated: {updatedStr || "--:--:--"} | Mode: {mode}
              </Badge>
            ) : marketLoading ? (
              <Badge variant="outline" className="text-[11px]">Loading live FX...</Badge>
            ) : (
              <Button type="button" size="sm" variant="outline" className="min-h-8 h-8 text-xs" onClick={retryMarket}>
                <RefreshCw className="w-3 h-3 mr-1" />
                Unavailable - Retry
              </Button>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center gap-3 rounded-xl border bg-muted/40 p-3">
          <span className="w-9 h-9 rounded-full bg-[#593B8B] text-white flex items-center justify-center font-bold shrink-0">
            π
          </span>
          <Input
            type="number"
            min="0"
            step="1"
            value={piAmount}
            onChange={(e) => setPiAmount(e.target.value)}
            className="text-lg font-bold tabular-nums h-11 bg-background"
            aria-label="Pi amount to convert"
          />
          <span className="text-sm font-semibold text-muted-foreground shrink-0">
            Pi {piUsd !== null ? `($${(amount * piUsd).toFixed(2)} USD)` : ""}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {CURRENCIES.map((cur) => {
            const usdFx = cur.code === "USD" ? 1 : fxRates?.[cur.code]
            const perPi = piUsd !== null && typeof usdFx === "number" ? piUsd * usdFx : null
            const converted = perPi !== null ? amount * perPi : null

            return (
              <div key={cur.code} className="rounded-lg border p-2.5 bg-card">
                <div className="flex items-center justify-between gap-1 text-xs text-muted-foreground">
                  <span className="font-bold text-foreground">{cur.code}</span>
                  <span className="text-[10px] truncate tabular-nums">
                    {perPi !== null
                      ? `1 π = ${perPi >= 1 ? perPi.toFixed(2) : perPi.toFixed(4)} ${cur.code}`
                      : marketLoading
                        ? "Loading..."
                        : "Unavailable"}
                  </span>
                </div>
                <p className="text-sm font-bold tabular-nums mt-1 truncate">
                  {converted !== null
                    ? formatRateValue(converted, cur.decimals)
                    : marketLoading
                      ? "Loading..."
                      : "Unavailable"}
                </p>
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}
