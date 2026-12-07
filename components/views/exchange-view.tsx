"use client"

import { useEffect, useMemo, useState } from "react"
import { TeosPageShell } from "@/components/teos-page-shell"
import { useAuth } from "@/contexts/auth-context"
import { bankingStore, useBankingStore } from "@/lib/banking-store"
import { ALT_ASSETS_ENABLED } from "@/lib/features"
import { AltAssetsUnavailable } from "@/components/alt-assets-unavailable"
import { useLiveMarket } from "@/hooks/use-live-market"
import { TradingViewChart } from "@/components/charts/tradingview-chart"
import { FinancialDisclaimer } from "@/components/financial-disclaimer"
import { ExternalWithdrawButton } from "@/components/external-withdraw-dialog"
import { ConfettiCelebration } from "@/components/confetti-celebration"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ArrowUpDown, ArrowLeftRight, CheckCircle2, BellRing, Trash2, AlertCircle, RefreshCw } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface AutoLimitOrder {
  id: string
  pair: "PI/USDT"
  targetPriceUsdt: number
  amountPi: number
  status: "Pending" | "Executed"
  createdAt: string
}

const SYMBOLS = ["PI", "USDT", "BTC", "ETH", "SOL", "XRP"] as const
const CHART_SYMBOLS = ["PI", "BTC", "ETH", "SOL", "GOLD"] as const

export function ExchangeView() {
  const { isDemoMode } = useAuth()
  const state = useBankingStore()
  const { toast } = useToast()
  const { market, marketLoading, telemetry, explorer, retryMarket } = useLiveMarket()

  const [fromSym, setFromSym] = useState<string>("PI")
  const [toSym, setToSym] = useState<string>("USDT")
  const [chartSym, setChartSym] = useState<string>("PI")
  const [payAmount, setPayAmount] = useState<string>("10")
  const [showConfetti, setShowConfetti] = useState(false)
  const [limitTargetInput, setLimitTargetInput] = useState("1.50")
  const [limitAmountInput, setLimitAmountInput] = useState("15")
  const [limitOrders, setLimitOrders] = useState<AutoLimitOrder[]>([])

  const livePiUsd = market?.piUsd ?? null

  // Real live USD quote map from CoinGecko / Binance Public API (null when offline — never invented)
  const priceUsdMap: Record<string, number | null> = useMemo(() => {
    const getUsd = (sym: string) => market?.crypto.find((c) => c.symbol === sym)?.usdPrice ?? null
    return {
      PI: livePiUsd,
      USDT: getUsd("USDT") ?? 1,
      BTC: getUsd("BTC"),
      ETH: getUsd("ETH"),
      SOL: getUsd("SOL"),
      XRP: getUsd("XRP"),
    }
  }, [market, livePiUsd])

  // Evaluate Auto-Limit orders ONLY against real livePiUsd oracle price
  useEffect(() => {
    if (livePiUsd === null) return
    const matching = limitOrders.filter(
      (ord) => ord.status === "Pending" && livePiUsd >= ord.targetPriceUsdt,
    )
    if (matching.length === 0) return

    matching.forEach((ord) => {
      if (!isDemoMode && !telemetry?.integrations?.exchangeApiConfigured) return
      try {
        const rec = bankingStore.executeExchangeSwap("PI", "USDT", ord.amountPi)
        setShowConfetti(true)
        toast({
          title: isDemoMode ? "Auto-Limit Demo Order Filled (Not Real Money)" : "Auto-Limit Order Filled!",
          description: `Real PI/USDT oracle hit $${livePiUsd.toFixed(4)} >= $${ord.targetPriceUsdt.toFixed(2)} -> ${rec.fromAmount} PI → ${rec.toAmount} USDT`,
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
        ord.status === "Pending" && livePiUsd >= ord.targetPriceUsdt
          ? { ...ord, status: "Executed" }
          : ord,
      ),
    )
  }, [livePiUsd, limitOrders, isDemoMode, telemetry?.integrations?.exchangeApiConfigured, toast])

  const parsedPay = Number.parseFloat(payAmount) || 0
  const fromUsd = priceUsdMap[fromSym]
  const toUsd = priceUsdMap[toSym]
  const unitRate =
    fromUsd !== null && fromUsd !== undefined && toUsd !== null && toUsd !== undefined && toUsd > 0
      ? fromUsd / toUsd
      : null

  const feePct = state.v3.proMembership.isPro ? 0.0005 : 0.001
  const receiveVal = unitRate !== null ? parsedPay * unitRate * (1 - feePct) : null
  const realDexReady = Boolean(telemetry?.integrations?.exchangeApiConfigured)
  const swapBlockedInReal = !isDemoMode && !realDexReady

  const handleFlip = () => {
    setFromSym(toSym)
    setToSym(fromSym)
  }

  const handleSwap = () => {
    if (fromSym === toSym) {
      toast({ title: "Select different currencies", variant: "destructive" })
      return
    }
    if (swapBlockedInReal) {
      toast({
        title: "Exchange Unavailable",
        description: "Switch to Demo Mode to test instant swaps, or connect Binance/DEX API keys on server.",
        variant: "destructive",
      })
      return
    }
    if (unitRate === null) {
      toast({
        title: "Live Oracle Rate Unavailable",
        description: "Cannot settle swap without verified real CoinGecko/Binance price feed.",
        variant: "destructive",
      })
      return
    }
    try {
      const rec = bankingStore.executeExchangeSwap(fromSym, toSym, parsedPay)
      setShowConfetti(true)
      toast({
        title: isDemoMode ? "DEMO - NOT REAL MONEY: Swap Completed" : "Pi Wallet Swap Completed!",
        description: `${rec.fromAmount} ${rec.fromSymbol} → ${rec.toAmount} ${rec.toSymbol}`,
      })
    } catch (err: unknown) {
      toast({
        title: "Swap Failed",
        description: err instanceof Error ? err.message : "Swap rejected.",
        variant: "destructive",
      })
    }
  }

  const piBal = isDemoMode ? state.wallets.find((w) => w.currency === "PI")?.availableBalance ?? 0 : explorer.balancePi ?? 0

  if (!ALT_ASSETS_ENABLED) {
    return (
      <AltAssetsUnavailable
        title="TEOS Exchange Not Available"
        description="Crypto and fiat swaps are not available in this build. TEOS BankChain currently supports Pi payments only."
      />
    )
  }

  return (
    <TeosPageShell>
      <ConfettiCelebration active={showConfetti} onComplete={() => setShowConfetti(false)} />
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight">TEOS Exchange — Live Crypto Liquidity</h1>
              <Badge className="bg-emerald-600 text-white">Fee: {state.v3.proMembership.isPro ? "0.05% PRO" : "0.1%"}</Badge>
              {isDemoMode ? (
                <Badge className="bg-amber-400 text-[#0B1A3A] font-bold">DEMO - NOT REAL MONEY</Badge>
              ) : (
                <Badge variant="outline" className="border-amber-500/40 text-amber-700 dark:text-amber-300">
                  {realDexReady ? "Live DEX Connected" : "Exchange Unavailable"}
                </Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              Live CoinGecko / OKX / Gate.io oracle · Balance: {piBal.toLocaleString()} π ·{" "}
              {livePiUsd !== null
                ? `Source: ${market?.pi?.source || market?.piSource || "CoinGecko"} | Updated: ${
                    market?.updatedAt
                      ? new Date(market.updatedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false })
                      : "--:--:--"
                  } | Mode: ${market?.mode || "Server"}`
                : marketLoading
                  ? "Loading live rate..."
                  : "Source: Offline"}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {state.v3.preferencesV10.exchangePaused && <Badge variant="destructive">Exchange Paused by Founder</Badge>}
            <Button variant="outline" size="sm" className="min-h-12" onClick={retryMarket}>
              <RefreshCw className="w-4 h-4 mr-1.5" />
              Retry Feed
            </Button>
            <ExternalWithdrawButton defaultAsset={toSym} availableBalance={piBal} />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Swap Card */}
          <Card className="lg:col-span-5 border-accent/30">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <ArrowLeftRight className="w-4 h-4 text-accent" />
                Instant Liquidity Swap
              </CardTitle>
              <CardDescription>
                {unitRate !== null
                  ? `Live Rate: 1 ${fromSym} = ${unitRate >= 1 ? unitRate.toFixed(4) : unitRate.toFixed(6)} ${toSym} · Fee: ${(feePct * 100).toFixed(2)}%`
                  : "Live oracle quote unavailable for this pair right now"}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {swapBlockedInReal && (
                <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>Real DEX cross-chain settlement is Coming Soon. Use Demo Mode to simulate swaps safely.</span>
                </div>
              )}

              {/* Box 1: You Pay */}
              <div className="rounded-xl border bg-muted/30 p-4 space-y-2">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>You Pay</span>
                  <span>{fromUsd !== null && fromUsd !== undefined ? `$${fromUsd.toLocaleString()} USD` : "Oracle —"}</span>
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
                <Button type="button" variant="outline" size="icon" className="rounded-full shadow-sm min-h-10 min-w-10" onClick={handleFlip}>
                  <ArrowUpDown className="w-4 h-4" />
                </Button>
              </div>

              {/* Box 2: You Receive */}
              <div className="rounded-xl border bg-muted/30 p-4 space-y-2">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>You Receive</span>
                  <span>{toUsd !== null && toUsd !== undefined ? `$${toUsd.toLocaleString()} USD` : "Oracle —"}</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex-1 h-12 rounded-md border bg-background px-3 flex items-center text-xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                    {receiveVal !== null ? (receiveVal >= 1 ? receiveVal.toFixed(4) : receiveVal.toFixed(6)) : "—"}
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

              <div className="rounded-lg bg-muted/40 px-3.5 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2">
                <span>
                  1 Pi = {livePiUsd !== null ? `$${livePiUsd.toFixed(4)} USD` : "Unavailable"}
                  {fromUsd !== null && fromUsd !== undefined ? ` · Est. $${(parsedPay * fromUsd).toFixed(2)}` : ""}
                </span>
                <span className="font-mono text-muted-foreground">
                  Fee: {(parsedPay * feePct).toFixed(4)} {fromSym}
                  {fromUsd !== null && fromUsd !== undefined ? ` ($${(parsedPay * feePct * fromUsd).toFixed(4)})` : ""}
                </span>
              </div>

              <Button
                className="w-full min-h-12 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold"
                onClick={handleSwap}
                disabled={state.v3.preferencesV10.exchangePaused || swapBlockedInReal || unitRate === null}
              >
                {swapBlockedInReal
                  ? "Exchange Unavailable"
                  : isDemoMode
                    ? "Swap Demo (Not Real Money)"
                    : "Swap with Pi Wallet"}
              </Button>
            </CardContent>
          </Card>

          {/* Official TradingView Lightweight Chart with Real API OHLCV */}
          <Card className="lg:col-span-7">
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base">Real-Time Market Chart (TradingView Lightweight Charts)</CardTitle>
                  <CardDescription>Real OHLCV bars via CoinGecko / OKX / Gate.io (zero random charts)</CardDescription>
                </div>
                <div className="flex flex-wrap gap-1">
                  {CHART_SYMBOLS.map((sym) => (
                    <Button
                      key={sym}
                      size="sm"
                      variant={chartSym === sym ? "default" : "outline"}
                      className={`h-8 text-xs ${chartSym === sym ? "bg-primary text-primary-foreground" : ""}`}
                      onClick={() => setChartSym(sym)}
                    >
                      {sym}
                    </Button>
                  ))}
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <TradingViewChart symbol={chartSym} height={285} title={`${chartSym}/USD Live Candlestick`} />
            </CardContent>
          </Card>
        </div>

        {/* Auto-Limit Order Queue */}
        <Card className="border-accent/30">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <BellRing className="w-4 h-4 text-accent" />
              Auto-Limit Order Engine (Evaluated vs Real Pi Price)
            </CardTitle>
            <CardDescription className="text-xs">
              Triggers automatically if verified real Pi/USD price ({livePiUsd !== null ? `$${livePiUsd.toFixed(4)}` : "unavailable"}) reaches your target.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap items-end gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground">Target PI/USDT ($)</label>
                <Input
                  type="number"
                  step="0.01"
                  value={limitTargetInput}
                  onChange={(e) => setLimitTargetInput(e.target.value)}
                  className="w-36 min-h-12 tabular-nums"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground">Swap Amount (PI)</label>
                <Input
                  type="number"
                  min="1"
                  value={limitAmountInput}
                  onChange={(e) => setLimitAmountInput(e.target.value)}
                  className="w-36 min-h-12 tabular-nums"
                />
              </div>
              <Button
                className="min-h-12 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold"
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
                    description: `Watching real CoinGecko Pi price for target $${target.toFixed(2)}.`,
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
            <CardTitle className="text-base">Recent Swaps ({isDemoMode ? "Demo Mode" : "Real Mode"})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {!isDemoMode ? (
              <p className="text-xs text-muted-foreground py-4 text-center">
                No settled real-mode DEX swaps yet — real cross-chain swap integration is Coming Soon.
              </p>
            ) : (
              state.v3.exchangeSwaps.slice(0, 5).map((sw) => (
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
              ))
            )}
          </CardContent>
        </Card>

        <FinancialDisclaimer />
      </div>
    </TeosPageShell>
  )
}
