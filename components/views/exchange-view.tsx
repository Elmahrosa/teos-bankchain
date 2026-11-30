"use client"

import { useEffect, useMemo, useState } from "react"
import { TeosPageShell } from "@/components/teos-page-shell"
import { useAuth } from "@/contexts/auth-context"
import { bankingStore, useBankingStore } from "@/lib/banking-store"
import { ConfettiCelebration } from "@/components/confetti-celebration"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ArrowUpDown, ArrowLeftRight, CheckCircle2, TrendingUp } from "lucide-react"
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell, CartesianGrid } from "recharts"
import { useToast } from "@/hooks/use-toast"

const SYMBOLS = ["PI", "USDT", "BTC", "ETH", "USD", "EUR"] as const

export function ExchangeView() {
  const { isDemoMode } = useAuth()
  const state = useBankingStore()
  const { toast } = useToast()

  const [fromSym, setFromSym] = useState<string>("PI")
  const [toSym, setToSym] = useState<string>("USDT")
  const [payAmount, setPayAmount] = useState<string>("10")
  const [showConfetti, setShowConfetti] = useState(false)
  const [candles, setCandles] = useState(() =>
    Array.from({ length: 14 }, (_, i) => {
      const base = 20.1 + Math.sin(i * 0.6) * 0.45
      return {
        tick: `T-${14 - i}`,
        price: Number(base.toFixed(2)),
        up: i % 3 !== 0,
      }
    }),
  )

  // Mock live candlestick update every 3 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      setCandles((prev) => {
        const last = prev[prev.length - 1]?.price || 20.5
        const delta = Number(((Math.random() - 0.48) * 0.32).toFixed(2))
        const nextPrice = Math.max(18.5, Math.min(23.5, Number((last + delta).toFixed(2))))
        return [
          ...prev.slice(1),
          {
            tick: new Date().toLocaleTimeString([], { minute: "2-digit", second: "2-digit" }),
            price: nextPrice,
            up: delta >= 0,
          },
        ]
      })
    }, 3000)
    return () => clearInterval(timer)
  }, [])

  const usdRate = state.v3.preferencesV10.piUsdRate || 20.5
  const priceUsdMap: Record<string, number> = useMemo(
    () => ({
      PI: usdRate,
      USDT: 1,
      USD: 1,
      EUR: 1.09,
      BTC: 92250,
      ETH: 3280,
    }),
    [usdRate],
  )

  const parsedPay = Number.parseFloat(payAmount) || 0
  const unitRate = (priceUsdMap[fromSym] || usdRate) / (priceUsdMap[toSym] || 1)
  const feePct = state.v3.proMembership.isPro ? 0.0005 : 0.001
  const receiveVal = parsedPay * unitRate * (1 - feePct)

  const handleFlip = () => {
    setFromSym(toSym)
    setToSym(fromSym)
  }

  const handleSwap = () => {
    if (fromSym === toSym) {
      toast({ title: "Select different currencies", variant: "destructive" })
      return
    }
    try {
      const rec = bankingStore.executeExchangeSwap(fromSym, toSym, parsedPay)
      setShowConfetti(true)
      toast({
        title: isDemoMode ? "Swap Demo Completed!" : "Pi Wallet Swap Completed!",
        description: `${rec.fromAmount} ${rec.fromSymbol} → ${rec.toAmount} ${rec.toSymbol} (Status: ${rec.status})`,
      })
    } catch (err: any) {
      toast({ title: "Swap Failed", description: err.message, variant: "destructive" })
    }
  }

  const piWallet = state.wallets.find((w) => w.currency === "PI")

  return (
    <TeosPageShell>
      <ConfettiCelebration active={showConfetti} onComplete={() => setShowConfetti(false)} />
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight">TEOS Exchange — Pi to Crypto &amp; Fiat</h1>
              <Badge className="bg-emerald-600 text-white">Fee: {state.v3.proMembership.isPro ? "0.05% PRO" : "0.1%"}</Badge>
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              Instant swap between Pi, USDT, BTC, ETH, USD, and EUR · Balance: {piWallet?.availableBalance.toLocaleString()} π
            </p>
          </div>
          {state.v3.preferencesV10.exchangePaused && <Badge variant="destructive">Exchange Temporarily Paused</Badge>}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Swap Card */}
          <Card className="lg:col-span-5 border-[#593B8B]/30">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <ArrowLeftRight className="w-4 h-4 text-[#593B8B]" />
                Instant Pi Liquidity Swap
              </CardTitle>
              <CardDescription>
                Rate: 1 {fromSym} = {unitRate >= 1 ? unitRate.toFixed(2) : unitRate.toFixed(6)} {toSym} · Fee: 0.1%
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Box 1: You Pay */}
              <div className="rounded-xl border bg-muted/30 p-4 space-y-2">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>You Pay</span>
                  <span>Pi / Multi-Asset</span>
                </div>
                <div className="flex items-center gap-3">
                  <Input
                    type="number"
                    min="0.01"
                    step="0.1"
                    value={payAmount}
                    onChange={(e) => setPayAmount(e.target.value)}
                    className="h-12 text-xl font-bold tabular-nums bg-background"
                  />
                  <Select value={fromSym} onValueChange={setFromSym}>
                    <SelectTrigger className="w-32 h-12 font-semibold bg-background">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {SYMBOLS.map((s) => (
                        <SelectItem key={s} value={s}>
                          {s}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex justify-center -my-2">
                <Button type="button" variant="outline" size="icon" className="rounded-full shadow-sm" onClick={handleFlip}>
                  <ArrowUpDown className="w-4 h-4" />
                </Button>
              </div>

              {/* Box 2: You Receive */}
              <div className="rounded-xl border bg-muted/30 p-4 space-y-2">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>You Receive</span>
                  <span>Estimated Net Output</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex-1 h-12 rounded-md border bg-background px-3 flex items-center text-xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                    {receiveVal >= 1 ? receiveVal.toFixed(2) : receiveVal.toFixed(5)}
                  </div>
                  <Select value={toSym} onValueChange={setToSym}>
                    <SelectTrigger className="w-32 h-12 font-semibold bg-background">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {SYMBOLS.map((s) => (
                        <SelectItem key={s} value={s}>
                          {s}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="rounded-lg bg-muted/40 px-3.5 py-2.5 text-xs flex items-center justify-between">
                <span>1 Pi = {usdRate} USDT</span>
                <span className="font-mono text-muted-foreground">Fee: {(parsedPay * feePct).toFixed(4)} {fromSym}</span>
              </div>

              <Button
                className="w-full min-h-12 bg-[#593B8B] hover:bg-[#492e75] text-white font-semibold"
                onClick={handleSwap}
                disabled={state.v3.preferencesV10.exchangePaused}
              >
                {isDemoMode ? "Swap Demo" : "Swap with Pi Wallet"}
              </Button>
            </CardContent>
          </Card>

          {/* Live Pi/USDT Candlestick Chart */}
          <Card className="lg:col-span-7">
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-emerald-600" />
                    Live PI / USDT Market Feed (3s Updates)
                  </CardTitle>
                  <CardDescription>Real-time mock candlestick momentum feed</CardDescription>
                </div>
                <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-mono">
                  ${candles[candles.length - 1]?.price.toFixed(2)} USDT
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={candles}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="tick" tick={{ fontSize: 11 }} />
                    <YAxis domain={[18, 24]} tick={{ fontSize: 11 }} tickFormatter={(v) => `$${v}`} />
                    <Tooltip formatter={(val: number) => [`$${val.toFixed(2)}`, "PI/USDT"]} />
                    <Bar dataKey="price" radius={[4, 4, 0, 0]}>
                      {candles.map((c, idx) => (
                        <Cell key={idx} fill={c.up ? "#10B981" : "#EF4444"} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Last 5 Swaps */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent Swaps (Last 5 Completed)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {state.v3.exchangeSwaps.slice(0, 5).map((sw) => (
              <div key={sw.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-xs">
                <div>
                  <p className="font-semibold text-sm">
                    {sw.fromAmount} {sw.fromSymbol} → {sw.toAmount} {sw.toSymbol}
                  </p>
                  <p className="text-muted-foreground">
                    Rate: {sw.rate} · Fee: {sw.feePi} π · {new Date(sw.createdAt).toLocaleString()}
                  </p>
                </div>
                <Badge className="bg-emerald-600 text-white">
                  <CheckCircle2 className="w-3 h-3 mr-1" />
                  {sw.status}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </TeosPageShell>
  )
}
