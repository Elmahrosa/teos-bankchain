"use client"

import { useEffect, useState } from "react"
import { TeosPageShell } from "@/components/teos-page-shell"
import { bankingStore, useBankingStore, type StockAsset } from "@/lib/banking-store"
import { ConfettiCelebration } from "@/components/confetti-celebration"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { TrendingUp, TrendingDown, PieChart as PieIcon } from "lucide-react"
import { ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell, Tooltip } from "recharts"
import { useToast } from "@/hooks/use-toast"

const PIE_COLORS = ["#593B8B", "#10B981", "#F59E0B", "#3B82F6", "#EC4899", "#6366F1"]

export function StocksView() {
  const state = useBankingStore()
  const { toast } = useToast()
  const [tradeStock, setTradeStock] = useState<{ stock: StockAsset; mode: "buy" | "sell" } | null>(null)
  const [tradeAmount, setTradeAmount] = useState("50")
  const [showConfetti, setShowConfetti] = useState(false)

  // Live mock market prices every 3 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      bankingStore.tickMarketPrices()
    }, 3000)
    return () => clearInterval(timer)
  }, [])

  const portfolioRows = state.v3.stockHoldings.map((h) => {
    const live = state.v3.stocks.find((s) => s.symbol === h.symbol)
    const currPrice = live?.pricePi || h.avgBuyPi
    const valuePi = h.shares * currPrice
    const costPi = h.shares * h.avgBuyPi
    const pnlPi = valuePi - costPi
    return { ...h, currPrice, valuePi, pnlPi }
  })

  const totalPortfolioPi = portfolioRows.reduce((s, r) => s + r.valuePi, 0)
  const totalPnlPi = portfolioRows.reduce((s, r) => s + r.pnlPi, 0)

  const handleTradeSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!tradeStock) return
    const val = Number.parseFloat(tradeAmount)
    if (!Number.isFinite(val) || val <= 0) return
    try {
      if (tradeStock.mode === "buy") {
        bankingStore.buyStock(tradeStock.stock.symbol, val)
        setShowConfetti(true)
        toast({ title: `Bought ${tradeStock.stock.symbol}!`, description: `Invested ${val} π (+0.2 π fee).` })
      } else {
        bankingStore.sellStock(tradeStock.stock.symbol, val)
        toast({ title: `Sold ${val} shares of ${tradeStock.stock.symbol}` })
      }
      setTradeStock(null)
    } catch (err: any) {
      toast({ title: "Trade Failed", description: err.message, variant: "destructive" })
    }
  }

  return (
    <TeosPageShell>
      <ConfettiCelebration active={showConfetti} onComplete={() => setShowConfetti(false)} />

      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
                <TrendingUp className="w-6 h-6 text-[#593B8B]" />
                TEOS Stock Market — Global Equities in Pi
              </h1>
              <Badge className="bg-emerald-600 text-white">Live 3s Tick · 0.2 π Fee</Badge>
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              Own fractional shares of AAPL, TSLA, NVDA, AMZN, GOOGL, and MSFT settled directly with Pi.
            </p>
          </div>
        </div>

        {/* Stock Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {state.v3.stocks.map((st) => {
            const up = st.changePct >= 0
            const chartData = st.sparkline.map((v, i) => ({ idx: i, v }))
            return (
              <Card key={st.symbol} className="border-[#593B8B]/20">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-xl bg-[#593B8B] text-white font-bold flex items-center justify-center">
                        {st.symbol[0]}
                      </div>
                      <div>
                        <CardTitle className="text-base">{st.symbol}</CardTitle>
                        <CardDescription className="text-xs">{st.name}</CardDescription>
                      </div>
                    </div>
                    <Badge className={up ? "bg-emerald-600 text-white" : "bg-destructive text-white"}>
                      {up ? <TrendingUp className="w-3 h-3 mr-1" /> : <TrendingDown className="w-3 h-3 mr-1" />}
                      {up ? "+" : ""}
                      {st.changePct.toFixed(2)}%
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-2xl font-bold tabular-nums">{st.pricePi} π</span>
                    <div className="w-28 h-12">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={chartData}>
                          <Line type="monotone" dataKey="v" stroke={up ? "#10B981" : "#EF4444"} strokeWidth={2} dot={false} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      size="sm"
                      className="bg-[#593B8B] hover:bg-[#492e75] text-white"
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
                <CardTitle className="text-base">My Stock Portfolio</CardTitle>
                <div className="flex items-center gap-3 text-xs">
                  <span>Value: <strong className="text-sm">{totalPortfolioPi.toFixed(2)} π</strong></span>
                  <Badge className={totalPnlPi >= 0 ? "bg-emerald-600 text-white" : "bg-destructive text-white"}>
                    P&amp;L: {totalPnlPi >= 0 ? "+" : ""}{totalPnlPi.toFixed(2)} π
                  </Badge>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-2.5 text-xs">
              {portfolioRows.map((row) => (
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
              ))}
            </CardContent>
          </Card>

          <Card className="lg:col-span-5">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <PieIcon className="w-4 h-4 text-[#593B8B]" /> Allocation Chart
              </CardTitle>
            </CardHeader>
            <CardContent className="h-56">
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
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog open={Boolean(tradeStock)} onOpenChange={(o) => !o && setTradeStock(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {tradeStock?.mode === "buy" ? "Buy" : "Sell"} {tradeStock?.stock.symbol} ({tradeStock?.stock.name})
            </DialogTitle>
            <DialogDescription>
              Live Price: {tradeStock?.stock.pricePi} π / share · Flat Fee: 0.2 π
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleTradeSubmit} className="space-y-3">
            <div>
              <Label className="text-xs">{tradeStock?.mode === "buy" ? "Investment Amount (Pi)" : "Shares to Sell"}</Label>
              <Input type="number" step="0.1" min="0.1" value={tradeAmount} onChange={(e) => setTradeAmount(e.target.value)} required />
            </div>
            <Button type="submit" className="w-full bg-[#593B8B] text-white">
              Confirm {tradeStock?.mode === "buy" ? "Buy with Pi" : "Sell Order"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </TeosPageShell>
  )
}
