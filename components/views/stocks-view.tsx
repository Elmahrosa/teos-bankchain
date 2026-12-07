"use client"

import { useState } from "react"
import { TeosPageShell } from "@/components/teos-page-shell"
import { useAuth } from "@/contexts/auth-context"
import { bankingStore, useBankingStore, type StockAsset } from "@/lib/banking-store"
import { ALT_ASSETS_ENABLED } from "@/lib/features"
import { AltAssetsUnavailable } from "@/components/alt-assets-unavailable"
import { useLiveMarket } from "@/hooks/use-live-market"
import { TradingViewChart } from "@/components/charts/tradingview-chart"
import { FinancialDisclaimer } from "@/components/financial-disclaimer"
import { ConfettiCelebration } from "@/components/confetti-celebration"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { TrendingUp, TrendingDown, PieChart as PieIcon, RefreshCw } from "lucide-react"
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from "recharts"
import { useToast } from "@/hooks/use-toast"

const PIE_COLORS = ["var(--chart-1)", "#10B981", "#F59E0B", "#3B82F6", "#EC4899", "#6366F1"]

export function StocksView() {
  const { isDemoMode } = useAuth()
  const state = useBankingStore()
  const { toast } = useToast()
  const { market, refreshMarket } = useLiveMarket()
  const [selectedChartSym, setSelectedChartSym] = useState("AAPL")
  const [tradeStock, setTradeStock] = useState<{ stock: StockAsset; mode: "buy" | "sell" } | null>(null)
  const [tradeAmount, setTradeAmount] = useState("50")
  const [showConfetti, setShowConfetti] = useState(false)

  // Map live Yahoo Finance quotes onto stock list — never invent fake 3s ticks!
  const liveStocks = state.v3.stocks.map((st) => {
    const yahoo = market?.stocks.find((q) => q.symbol === st.symbol)
    return {
      ...st,
      usdPrice: yahoo?.usdPrice ?? null,
      livePiPrice: yahoo?.piPrice ?? null,
      liveChangePct: yahoo?.change24hPct ?? null,
      source: yahoo?.source || "Yahoo Finance API",
    }
  })

  const portfolioRows = isDemoMode
    ? state.v3.stockHoldings.map((h) => {
        const live = liveStocks.find((s) => s.symbol === h.symbol)
        const currPrice = live?.livePiPrice ?? h.avgBuyPi
        const valuePi = h.shares * currPrice
        const costPi = h.shares * h.avgBuyPi
        const pnlPi = valuePi - costPi
        return { ...h, currPrice, valuePi, pnlPi }
      })
    : []

  const totalPortfolioPi = portfolioRows.reduce((s, r) => s + r.valuePi, 0)
  const totalPnlPi = portfolioRows.reduce((s, r) => s + r.pnlPi, 0)

  const handleTradeSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!tradeStock) return
    if (!isDemoMode) {
      toast({
        title: "Partner Brokerage Custody Required",
        description: "Live NYSE synthetic allocation requires partner broker KYC; test allocation safely in Demo Mode.",
      })
      setTradeStock(null)
      return
    }
    const val = Number.parseFloat(tradeAmount)
    if (!Number.isFinite(val) || val <= 0) return
    try {
      if (tradeStock.mode === "buy") {
        bankingStore.buyStock(tradeStock.stock.symbol, val)
        setShowConfetti(true)
        toast({ title: `DEMO: Bought ${tradeStock.stock.symbol}`, description: `Invested ${val} π (+0.2 π fee).` })
      } else {
        bankingStore.sellStock(tradeStock.stock.symbol, val)
        toast({ title: `DEMO: Sold ${val} shares of ${tradeStock.stock.symbol}` })
      }
      setTradeStock(null)
    } catch (err: unknown) {
      toast({
        title: "Trade Failed",
        description: err instanceof Error ? err.message : "Trade error",
        variant: "destructive",
      })
    }
  }

  if (!ALT_ASSETS_ENABLED) {
    return (
      <AltAssetsUnavailable
        title="Equities Not Available"
        description="USD-priced equities and brokerage trading are not available in this build. TEOS BankChain currently supports Pi payments only."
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
              <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
                <TrendingUp className="w-6 h-6 text-accent" />
                TEOS Stock Market — Live Equities in Pi
              </h1>
              <Badge className="bg-emerald-600 text-white">Yahoo Finance Live Oracle (30s)</Badge>
              {isDemoMode && <Badge className="bg-amber-400 text-[#0B1A3A] font-bold">DEMO - NOT REAL MONEY</Badge>}
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              Real-time quotes for AAPL, TSLA, NVDA, AMZN, GOOGL, and MSFT converted at live CoinGecko Pi/USD rate.
            </p>
          </div>
          <Button variant="outline" className="min-h-12" onClick={refreshMarket}>
            <RefreshCw className="w-4 h-4 mr-1.5" /> Refresh Quotes
          </Button>
        </div>

        {/* Real Yahoo Finance Candlestick Chart */}
        <Card className="border-accent/25">
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base">{selectedChartSym} — Real Market Candlestick</CardTitle>
                <CardDescription>Daily OHLCV candles from Yahoo Finance API (zero simulated data)</CardDescription>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {liveStocks.map((st) => (
                  <Button
                    key={st.symbol}
                    size="sm"
                    variant={selectedChartSym === st.symbol ? "default" : "outline"}
                    className={`h-8 text-xs ${selectedChartSym === st.symbol ? "bg-primary text-primary-foreground" : ""}`}
                    onClick={() => setSelectedChartSym(st.symbol)}
                  >
                    {st.symbol}
                  </Button>
                ))}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <TradingViewChart symbol={selectedChartSym} height={260} title={`${selectedChartSym} Real Equities OHLCV`} />
          </CardContent>
        </Card>

        {/* Stock Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {liveStocks.map((st) => {
            const up = (st.liveChangePct ?? 0) >= 0
            return (
              <Card key={st.symbol} className="border-accent/20">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-xl bg-primary text-primary-foreground font-bold flex items-center justify-center">
                        {st.symbol[0]}
                      </div>
                      <div>
                        <CardTitle className="text-base">{st.symbol}</CardTitle>
                        <CardDescription className="text-xs">{st.name}</CardDescription>
                      </div>
                    </div>
                    {st.liveChangePct !== null ? (
                      <Badge className={up ? "bg-emerald-600 text-white" : "bg-destructive text-white"}>
                        {up ? <TrendingUp className="w-3 h-3 mr-1" /> : <TrendingDown className="w-3 h-3 mr-1" />}
                        {up ? "+" : ""}
                        {st.liveChangePct.toFixed(2)}%
                      </Badge>
                    ) : (
                      <Badge variant="outline">Unavailable</Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-baseline justify-between">
                    <div>
                      <span className="text-2xl font-bold tabular-nums">
                        {st.usdPrice !== null ? `$${st.usdPrice.toFixed(2)}` : "Unavailable"}
                      </span>
                      <p className="text-xs text-muted-foreground tabular-nums">
                        {st.livePiPrice !== null ? `≈ ${st.livePiPrice.toLocaleString()} π` : "Pi conversion pending"}
                      </p>
                    </div>
                    <Badge variant="outline" className="text-[10px]">
                      {st.source}
                    </Badge>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      size="sm"
                      className="min-h-12 bg-primary hover:bg-primary/90 text-primary-foreground"
                      onClick={() => {
                        setTradeAmount("50")
                        setTradeStock({ stock: st, mode: "buy" })
                      }}
                    >
                      Buy
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="min-h-12"
                      onClick={() => {
                        setTradeAmount("0.5")
                        setTradeStock({ stock: st, mode: "sell" })
                      }}
                    >
                      Sell
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>

        {/* My Portfolio */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Card className="lg:col-span-7">
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="text-base">
                  My Stock Portfolio {isDemoMode ? "(Demo)" : "(Real Partner Custody)"}
                </CardTitle>
                <div className="flex items-center gap-3 text-xs">
                  <span>Value: <strong className="text-sm">{totalPortfolioPi.toFixed(2)} π</strong></span>
                  <Badge className={totalPnlPi >= 0 ? "bg-emerald-600 text-white" : "bg-destructive text-white"}>
                    P&amp;L: {totalPnlPi >= 0 ? "+" : ""}{totalPnlPi.toFixed(2)} π
                  </Badge>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-2.5 text-xs">
              {portfolioRows.length === 0 ? (
                <p className="text-muted-foreground py-6 text-center">
                  No synthetic stock holdings yet — connect partner brokerage or try Demo Mode.
                </p>
              ) : (
                portfolioRows.map((row) => (
                  <div key={row.symbol} className="rounded-lg border p-3 flex items-center justify-between">
                    <div>
                      <p className="font-bold text-sm">{row.symbol} · {row.shares} shares</p>
                      <p className="text-muted-foreground">Avg Buy: {row.avgBuyPi} π · Live: {row.currPrice} π</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold">{row.valuePi.toFixed(2)} π</p>
                      <p className={row.pnlPi >= 0 ? "text-emerald-600 font-semibold" : "text-destructive font-semibold"}>
                        {row.pnlPi >= 0 ? "+" : ""}{row.pnlPi.toFixed(2)} π
                      </p>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card className="lg:col-span-5">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <PieIcon className="w-4 h-4 text-accent" /> Allocation Chart
              </CardTitle>
            </CardHeader>
            <CardContent className="h-56">
              {portfolioRows.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-muted-foreground">
                  No open equity positions
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={portfolioRows} dataKey="valuePi" nameKey="symbol" cx="50%" cy="50%" outerRadius={75} label>
                      {portfolioRows.map((_, i) => (
                        <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v: number) => `${v.toFixed(2)} π`} />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </div>

        <FinancialDisclaimer extraText="Fractional stock is synthetic representation via partner, not direct NYSE ownership." />
      </div>

      <Dialog open={Boolean(tradeStock)} onOpenChange={(o) => !o && setTradeStock(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {tradeStock?.mode === "buy" ? "Buy" : "Sell"} {tradeStock?.stock.symbol} ({tradeStock?.stock.name})
            </DialogTitle>
            <DialogDescription>
              Live Yahoo Quote · Flat Fee: 0.2 π
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleTradeSubmit} className="space-y-3">
            <div>
              <Label className="text-xs">{tradeStock?.mode === "buy" ? "Investment Amount (Pi)" : "Shares to Sell"}</Label>
              <Input className="min-h-12" type="number" step="0.1" min="0.1" value={tradeAmount} onChange={(e) => setTradeAmount(e.target.value)} required />
            </div>
            <Button type="submit" className="w-full min-h-12 bg-primary text-primary-foreground">
              Confirm {tradeStock?.mode === "buy" ? "Buy with Pi" : "Sell Order"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </TeosPageShell>
  )
}
