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
import { ArrowUpDown, ArrowLeftRight, CheckCircle2, TrendingUp, Activity, BellRing, Trash2 } from "lucide-react"
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell, CartesianGrid } from "recharts"
import { useToast } from "@/hooks/use-toast"

interface AutoLimitOrder {
  id: string
  pair: "PI/USDT"
  targetPriceUsdt: number
  amountPi: number
  status: "Pending" | "Executed"
  createdAt: string
}

const SYMBOLS = ["PI", "USDT", "BTC", "ETH", "USD", "EUR"] as const

export function ExchangeView() {
  const { isDemoMode } = useAuth()
  const state = useBankingStore()
  const { toast } = useToast()

  const [fromSym, setFromSym] = useState<string>("PI")
  const [toSym, setToSym] = useState<string>("USDT")
  const [payAmount, setPayAmount] = useState<string>("10")
  const [showConfetti, setShowConfetti] = useState(false)
  const [limitTargetInput, setLimitTargetInput] = useState("20.75")
  const [limitAmountInput, setLimitAmountInput] = useState("15")
  const [limitOrders, setLimitOrders] = useState<AutoLimitOrder[]>([])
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

  // Mock live candlestick update every 3 seconds + evaluate queued Auto-Limit Orders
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

  const latestCandlePrice = candles[candles.length - 1]?.price || 20.5

  useEffect(() => {
    const matching = limitOrders.filter(
      (ord) => ord.status === "Pending" && latestCandlePrice >= ord.targetPriceUsdt,
    )
    if (matching.length === 0) return

    matching.forEach((ord) => {
      try {
        const rec = bankingStore.executeExchangeSwap("PI", "USDT", ord.amountPi)
        setShowConfetti(true)
        toast({
          title: isDemoMode ? "Auto-Limit Demo Order Filled!" : "Auto-Limit Order Filled!",
          description: `PI/USDT hit $${latestCandlePrice.toFixed(2)} (target $${ord.targetPriceUsdt.toFixed(2)}) -> swapped ${rec.fromAmount} PI → ${rec.toAmount} USDT`,
        })
      } catch (err: unknown) {
        toast({
          title: "Auto-Limit Order Skipped",
          description: err instanceof Error ? err.message : "Swap limit condition failed.",
          variant: "destructive",
        })
      }
    })

    setLimitOrders((prev) =>
      prev.map((ord) =>
        ord.status === "Pending" && latestCandlePrice >= ord.targetPriceUsdt
          ? { ...ord, status: "Executed" }
          : ord,
      ),
    )
  }, [latestCandlePrice, limitOrders, isDemoMode, toast])

  const aiMarketSignal = useMemo(() => {
    const prices = candles.map((c) => c.price)
    const sma14 = prices.reduce((s, p) => s + p, 0) / Math.max(1, prices.length)
    const recent5 = prices.slice(-5)
    const sma5 = recent5.reduce((s, p) => s + p, 0) / Math.max(1, recent5.length)
    let gains = 0
    let losses = 0
    for (let i = 1; i < prices.length; i++) {
      const diff = prices[i] - prices[i - 1]
      if (diff >= 0) gains += diff
      else losses += Math.abs(diff)
    }
    const rs = losses === 0 ? 3 : gains / losses
    const rsi = Math.round(100 - 100 / (1 + rs))
    const bias =
      sma5 > sma14 + 0.08 || rsi >= 62
        ? "Take Profit"
        : sma5 < sma14 - 0.08 || rsi <= 38
          ? "Accumulate"
          : "Neutral"
    return { sma5: Number(sma5.toFixed(2)), sma14: Number(sma14.toFixed(2)), rsi, bias }
  }, [candles])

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

          {/* Live Pi/USDT Candlestick Chart + AI Momentum Signal */}
          <Card className="lg:col-span-7">
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-emerald-600" />
                    Live PI / USDT Market Feed (3s Updates)
                  </CardTitle>
                  <CardDescription>Real-time candlestick momentum + AI SMA/RSI Signal</CardDescription>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    className={
                      aiMarketSignal.bias === "Accumulate"
                        ? "bg-emerald-600 text-white"
                        : aiMarketSignal.bias === "Take Profit"
                          ? "bg-amber-500 text-[#0B1A3A]"
                          : "bg-slate-600 text-white"
                    }
                  >
                    <Activity className="w-3 h-3 mr-1" />
                    AI Signal: {aiMarketSignal.bias} (RSI {aiMarketSignal.rsi})
                  </Badge>
                  <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-mono">
                    ${latestCandlePrice.toFixed(2)} USDT
                  </Badge>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="h-56 w-full">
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
              <div className="rounded-lg border bg-muted/30 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-mono">SMA-5: ${aiMarketSignal.sma5} · SMA-14: ${aiMarketSignal.sma14}</span>
                <span className="text-muted-foreground">
                  {aiMarketSignal.bias === "Accumulate"
                    ? "Short-term pullback below SMA-14 — favorable Pi accumulation zone."
                    : aiMarketSignal.bias === "Take Profit"
                      ? "Momentum above SMA-14 — consider setting an Auto-Limit swap below."
                      : "Consolidating near equilibrium — watch trigger levels."}
                </span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Auto-Limit Order Queue */}
        <Card className="border-[#593B8B]/30">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <BellRing className="w-4 h-4 text-[#593B8B]" />
              Auto-Limit Order Engine (Sell PI → USDT at Target Price)
            </CardTitle>
            <CardDescription className="text-xs">
              Queue an automatic Pi swap that triggers the moment the live 3s market price hits your target.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap items-end gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground">Target PI/USDT ($)</label>
                <Input
                  type="number"
                  step="0.05"
                  value={limitTargetInput}
                  onChange={(e) => setLimitTargetInput(e.target.value)}
                  className="w-36 h-10 tabular-nums"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground">Swap Amount (PI)</label>
                <Input
                  type="number"
                  min="1"
                  value={limitAmountInput}
                  onChange={(e) => setLimitAmountInput(e.target.value)}
                  className="w-36 h-10 tabular-nums"
                />
              </div>
              <Button
                className="h-10 bg-[#593B8B] hover:bg-[#492e75] text-white font-semibold"
                onClick={() => {
                  const target = Number.parseFloat(limitTargetInput)
                  const amount = Number.parseFloat(limitAmountInput)
                  if (!target || !amount || amount <= 0) {
                    toast({ title: "Invalid limit order values", variant: "destructive" })
                    return
                  }
                  setLimitOrders((prev) => [
                    {
                      id: `lim_${Date.now().toString(36)}`,
                      pair: "PI/USDT",
                      targetPriceUsdt: target,
                      amountPi: amount,
                      status: "Pending",
                      createdAt: new Date().toISOString(),
                    },
                    ...prev,
                  ])
                  toast({
                    title: "Auto-Limit Order Queued",
                    description: `Will auto-swap ${amount} PI → USDT if live price reaches $${target.toFixed(2)}.`,
                  })
                }}
              >
                Queue Auto-Limit Order
              </Button>
            </div>

            {limitOrders.length > 0 && (
              <div className="space-y-2">
                {limitOrders.map((ord) => (
                  <div key={ord.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs">
                    <div>
                      <span className="font-semibold">{ord.pair} · Swap {ord.amountPi} π</span>
                      <span className="text-muted-foreground ml-2">Target ≥ ${ord.targetPriceUsdt.toFixed(2)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className={ord.status === "Executed" ? "bg-emerald-600 text-white" : "bg-amber-500 text-[#0B1A3A]"}>
                        {ord.status}
                      </Badge>
                      {ord.status === "Pending" && (
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7 text-muted-foreground hover:text-destructive"
                          onClick={() => setLimitOrders((prev) => prev.filter((item) => item.id !== ord.id))}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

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
