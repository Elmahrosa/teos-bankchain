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
    <Card className="hairline-card gap-0 py-0">
      <CardHeader className="border-b border-border p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-2">
            <CardTitle className="flex items-center gap-2 font-serif text-2xl font-medium text-foreground">
              <ArrowLeftRight className="w-4 h-4 text-accent" />
              Live Pi Multi-Currency Converter
            </CardTitle>
            <CardDescription className="font-mono text-[0.6rem] uppercase leading-relaxed tracking-[0.12em]">
              100% live {piSource !== "Offline" ? `${piSource}${fxSource ? ` + ${fxSource}` : ""}` : "market"} rates — zero hardcoded FX
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            {piUsd !== null ? (
              <Badge variant="outline" className="rounded-[2px] border-border text-[9px] font-normal text-muted-foreground">
                <Clock className="w-3 h-3 text-accent" />
                Source: {piSource} | Updated: {updatedStr || "--:--:--"} | Mode: {mode}
              </Badge>
            ) : marketLoading ? (
              <Badge variant="outline" className="rounded-[2px] border-border text-[9px] font-normal text-muted-foreground">
                Loading live FX...
              </Badge>
            ) : (
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-8 min-h-8 border-accent/50 font-mono text-[0.6rem] uppercase tracking-[0.12em] text-accent hover:bg-accent hover:text-accent-foreground"
                onClick={retryMarket}
              >
                <RefreshCw className="w-3 h-3" />
                Unavailable - Retry
              </Button>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4 p-5 sm:p-6">
        <div className="flex items-center gap-3 border border-border bg-muted/40 p-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[2px] bg-primary font-mono text-lg text-primary-foreground">
            π
          </span>
          <Input
            type="number"
            min="0"
            step="1"
            value={piAmount}
            onChange={(e) => setPiAmount(e.target.value)}
            className="h-11 border-border bg-background font-mono text-lg font-bold tabular-nums text-foreground"
            aria-label="Pi amount to convert"
          />
          <span className="shrink-0 font-mono text-[0.65rem] uppercase tracking-[0.12em] text-muted-foreground">
            Pi {piUsd !== null ? `($${(amount * piUsd).toFixed(2)} USD)` : ""}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {CURRENCIES.map((cur) => {
            const usdFx = cur.code === "USD" ? 1 : fxRates?.[cur.code]
            const perPi = piUsd !== null && typeof usdFx === "number" ? piUsd * usdFx : null
            const converted = perPi !== null ? amount * perPi : null

            return (
              <div key={cur.code} className="rounded-[4px] border border-border bg-card p-2.5">
                <div className="flex items-center justify-between gap-1 text-xs text-muted-foreground">
                  <span className="font-mono text-[0.6rem] font-medium uppercase tracking-[0.12em] text-foreground">
                    {cur.code}
                  </span>
                  <span className="truncate font-mono text-[0.55rem] tabular-nums">
                    {perPi !== null
                      ? `1 π = ${perPi >= 1 ? perPi.toFixed(2) : perPi.toFixed(4)} ${cur.code}`
                      : marketLoading
                        ? "Loading..."
                        : "Unavailable"}
                  </span>
                </div>
                <p className="mt-1 truncate font-serif text-xl font-medium tabular-nums text-foreground">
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
