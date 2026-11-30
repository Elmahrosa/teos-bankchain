"use client"

import { useState } from "react"
import { useBankingStore } from "@/lib/banking-store"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { ArrowLeftRight, Clock } from "lucide-react"

export function PiConverterWidget() {
  const state = useBankingStore()
  const [piAmount, setPiAmount] = useState("10")

  const amount = Math.max(0, Number.parseFloat(piAmount) || 0)
  const usdRate = state.v3?.preferencesV10?.piUsdRate || 20.5

  const rows = [
    { code: "USD", label: "US Dollar", value: (amount * usdRate).toLocaleString(undefined, { maximumFractionDigits: 2 }), rate: `1 Pi = $${usdRate}` },
    { code: "IDR", label: "Indonesian Rupiah", value: Math.round(amount * 314159).toLocaleString(), rate: "1 Pi = 314,159 IDR" },
    { code: "EGP", label: "Egyptian Pound", value: (amount * 48.2).toLocaleString(undefined, { maximumFractionDigits: 2 }), rate: "1 Pi = 48.2 EGP" },
    { code: "NGN", label: "Nigerian Naira", value: Math.round(amount * 78500).toLocaleString(), rate: "1 Pi = 78,500 NGN" },
    { code: "PHP", label: "Philippine Peso", value: Math.round(amount * 2890).toLocaleString(), rate: "1 Pi = 2,890 PHP" },
  ]

  return (
    <Card className="border-primary/20">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <ArrowLeftRight className="w-4 h-4 text-[#593B8B]" />
              Pi Currency Converter
            </CardTitle>
            <CardDescription className="text-xs">Instant global conversion across major Pi corridors</CardDescription>
          </div>
          <Badge variant="outline" className="text-[11px] gap-1">
            <Clock className="w-3 h-3 text-emerald-600" />
            Rate updated 2 min ago
          </Badge>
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
            step="0.5"
            value={piAmount}
            onChange={(e) => setPiAmount(e.target.value)}
            className="text-lg font-bold tabular-nums h-11 bg-background"
            aria-label="Pi amount to convert"
          />
          <span className="text-sm font-semibold text-muted-foreground shrink-0">Pi</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {rows.map((row) => (
            <div key={row.code} className="rounded-lg border p-2.5 bg-card">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="font-bold text-foreground">{row.code}</span>
                <span className="text-[10px]">{row.rate}</span>
              </div>
              <p className="text-sm font-bold tabular-nums mt-1 truncate">{row.value}</p>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
