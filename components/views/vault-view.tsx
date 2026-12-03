"use client"

import { useState } from "react"
import { TeosPageShell } from "@/components/teos-page-shell"
import { useAuth } from "@/contexts/auth-context"
import { bankingStore, useBankingStore } from "@/lib/banking-store"
import { useLiveMarket } from "@/hooks/use-live-market"
import { TradingViewChart } from "@/components/charts/tradingview-chart"
import { FinancialDisclaimer } from "@/components/financial-disclaimer"
import { ExternalWithdrawButton } from "@/components/external-withdraw-dialog"
import { TeosContractBadge } from "@/components/teos-contract-badge"
import { TeosStakingPanel } from "@/components/teos-staking-panel"
import { ConfettiCelebration } from "@/components/confetti-celebration"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Coins, Truck, ShieldCheck, FileCheck2 } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

export function GoldVaultView() {
  const { isDemoMode, user } = useAuth()
  const state = useBankingStore()
  const { toast } = useToast()
  const { market, marketLoading, retryMarket } = useLiveMarket()
  const gv = state.v3.goldVault

  const [grams, setGrams] = useState("2")
  const [deliveryGrams, setDeliveryGrams] = useState("5")
  const [deliveryAddress, setDeliveryAddress] = useState("Marina Walk, Dubai, UAE")
  const [showConfetti, setShowConfetti] = useState(false)

  const parsedGrams = Number.parseFloat(grams) || 1
  const liveGoldUsdPerGram = market?.paxg?.pricePerGram ?? market?.goldUsdPerGram ?? null
  const liveGoldPiPerGram = market?.paxg?.piPerGram ?? market?.goldPiPerGram ?? null
  const gramsHeld = isDemoMode ? gv.gramsOwned : 0
  const totalPiValue = liveGoldPiPerGram !== null ? gramsHeld * liveGoldPiPerGram : null
  const totalUsdValue = liveGoldUsdPerGram !== null ? gramsHeld * liveGoldUsdPerGram : null

  return (
    <TeosPageShell>
      <ConfettiCelebration active={showConfetti} onComplete={() => setShowConfetti(false)} />

      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
                <Coins className="w-6 h-6 text-amber-500" />
                TEOS Gold Vault 2.0 — Physical Gold Bullion
              </h1>
              <Badge className="bg-amber-500 text-slate-950 font-semibold">
                Brink&apos;s Dubai &amp; Zurich Partner Vault
              </Badge>
              {isDemoMode && <Badge className="bg-amber-400 text-[#0B1A3A] font-bold">DEMO - NOT REAL MONEY</Badge>}
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              Real-time LBMA/PAXG spot pricing:{" "}
              {liveGoldUsdPerGram !== null
                ? `$${liveGoldUsdPerGram.toFixed(2)}/g USD (${liveGoldPiPerGram !== null ? `${liveGoldPiPerGram.toFixed(2)} π/g` : "Pi rate unavailable"}) · Source: ${
                    market?.paxg?.source || market?.goldSource || "CoinGecko"
                  } | Updated: ${
                    market?.updatedAt
                      ? new Date(market.updatedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false })
                      : "--:--:--"
                  } | Mode: ${market?.mode || "Server"}`
                : marketLoading
                  ? "Loading live PAXG gold price..."
                  : "Unavailable · Source: Offline"}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {liveGoldUsdPerGram === null && !marketLoading && (
              <Button variant="outline" className="min-h-12" onClick={retryMarket}>
                Retry Gold Feed
              </Button>
            )}
            <ExternalWithdrawButton defaultAsset="PI" />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="border-amber-500/40 bg-amber-500/5">
            <CardContent className="pt-5">
              <p className="text-xs text-muted-foreground">My Physical Gold Holdings</p>
              <p className="text-3xl font-bold text-amber-600 dark:text-amber-400 mt-1">{gramsHeld} grams</p>
              <p className="text-xs text-muted-foreground mt-1">999.9 Fine 24K Bullion</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-5">
              <p className="text-xs text-muted-foreground">Live Marked Vault Value</p>
              <p className="text-3xl font-bold mt-1 tabular-nums">
                {totalPiValue !== null ? `${totalPiValue.toLocaleString(undefined, { maximumFractionDigits: 2 })} π` : "—"}
              </p>
              <p className="text-xs text-muted-foreground mt-1 tabular-nums">
                {totalUsdValue !== null ? `≈ $${totalUsdValue.toLocaleString(undefined, { maximumFractionDigits: 2 })} USD` : "Awaiting live gold feed"}
              </p>
            </CardContent>
          </Card>
          <Card className="border-emerald-500/30">
            <CardContent className="pt-5 space-y-1">
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <FileCheck2 className="w-3.5 h-3.5 text-emerald-600" /> Bullion Vault Certificate
              </p>
              <p className="text-sm font-bold font-mono">
                CERT-AU-{(user?.piUsername || "DEMO").toUpperCase()}-24K
              </p>
              <p className="text-xs text-muted-foreground">Custodian: Brink&apos;s Dubai &amp; Zurich Partner Vault</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Card className="lg:col-span-7">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Live PAXG / 24K Gold Candlestick (TradingView)</CardTitle>
              <CardDescription>Real Binance Public API PAXG/USDT OHLCV — zero mock chart arrays</CardDescription>
            </CardHeader>
            <CardContent>
              <TradingViewChart symbol="GOLD" height={265} title="PAXG/USDT Spot Gold" />
            </CardContent>
          </Card>

          <Card className="lg:col-span-5">
            <CardHeader>
              <CardTitle className="text-base">Buy / Sell Physical Gold</CardTitle>
              <CardDescription>
                Live Spot:{" "}
                {liveGoldPiPerGram !== null ? `${liveGoldPiPerGram.toFixed(2)} π / gram` : "Oracle unavailable"}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label className="text-xs">Amount in Grams</Label>
                <Input className="min-h-12" type="number" step="0.5" min="0.5" value={grams} onChange={(e) => setGrams(e.target.value)} />
                <p className="text-xs text-muted-foreground mt-1 tabular-nums">
                  Estimated Value:{" "}
                  {liveGoldPiPerGram !== null ? `${(parsedGrams * liveGoldPiPerGram).toFixed(2)} π` : "—"}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  className="min-h-12 bg-amber-500 hover:bg-amber-600 text-slate-950 font-semibold"
                  onClick={() => {
                    if (!isDemoMode) {
                      toast({
                        title: "Partner Bullion KYC Required",
                        description: "Live Brink's Dubai/Zurich physical allocation is available after bullion custodian settlement; test in Demo Mode.",
                      })
                      return
                    }
                    try {
                      bankingStore.buyGoldGrams(parsedGrams)
                      setShowConfetti(true)
                      toast({ title: `DEMO: Bought ${parsedGrams}g Physical Gold` })
                    } catch (err: unknown) {
                      toast({
                        title: "Buy Failed",
                        description: err instanceof Error ? err.message : "Failed",
                        variant: "destructive",
                      })
                    }
                  }}
                >
                  Buy Gold
                </Button>
                <Button
                  variant="outline"
                  className="min-h-12"
                  onClick={() => {
                    if (!isDemoMode) {
                      toast({ title: "No physical bullion allocated in Real Mode yet", variant: "destructive" })
                      return
                    }
                    try {
                      bankingStore.sellGoldGrams(parsedGrams)
                      toast({ title: `DEMO: Sold ${parsedGrams}g Gold for Pi` })
                    } catch (err: unknown) {
                      toast({
                        title: "Sell Failed",
                        description: err instanceof Error ? err.message : "Failed",
                        variant: "destructive",
                      })
                    }
                  }}
                >
                  Sell Gold
                </Button>
              </div>
              <div className="rounded-lg border bg-muted/30 p-3 text-xs flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  Every gram maps 1:1 to serialized bullion held with Brink&apos;s Dubai &amp; Zurich partner custody.
                </span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Physical Delivery + History */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Card className="lg:col-span-5 border-accent/25">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Truck className="w-4 h-4 text-accent" />
                Request Physical Gold Delivery
              </CardTitle>
              <CardDescription>Insured armored courier within 7 days · Flat 5 π security fee</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <Label className="text-xs">Grams to Deliver</Label>
                <Input className="min-h-12" type="number" min="1" step="0.5" value={deliveryGrams} onChange={(e) => setDeliveryGrams(e.target.value)} />
              </div>
              <div>
                <Label className="text-xs">Shipping Address</Label>
                <Input className="min-h-12" value={deliveryAddress} onChange={(e) => setDeliveryAddress(e.target.value)} />
              </div>
              <Button
                className="w-full min-h-12 bg-primary text-primary-foreground"
                onClick={() => {
                  if (!isDemoMode) {
                    toast({ title: "No physical gold holdings in Real Mode to ship", variant: "destructive" })
                    return
                  }
                  try {
                    const del = bankingStore.requestGoldDelivery(Number.parseFloat(deliveryGrams) || 1, deliveryAddress)
                    setShowConfetti(true)
                    toast({ title: "DEMO Gold Bar Shipment Scheduled", description: `${del.grams}g · ${del.status}` })
                  } catch (err: unknown) {
                    toast({
                      title: "Request Failed",
                      description: err instanceof Error ? err.message : "Failed",
                      variant: "destructive",
                    })
                  }
                }}
              >
                Request Physical Delivery (Fee: 5 π)
              </Button>
            </CardContent>
          </Card>

          <Card className="lg:col-span-7">
            <CardHeader>
              <CardTitle className="text-base">Gold Vault Audit History</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              {!isDemoMode ? (
                <p className="text-muted-foreground py-6 text-center">No physical gold custody records yet in Real Mode.</p>
              ) : (
                gv.history.map((h) => (
                  <div key={h.id} className="rounded-lg border p-3 flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-sm">{h.action} {h.grams}g 24K Gold</p>
                      <p className="text-muted-foreground">{new Date(h.createdAt).toLocaleString()}</p>
                    </div>
                    <Badge variant="outline">{h.piValue} π</Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-3 pt-2">
          <TeosContractBadge compact />
          <TeosStakingPanel />
        </div>

        <FinancialDisclaimer />
      </div>
    </TeosPageShell>
  )
}
