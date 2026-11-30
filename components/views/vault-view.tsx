"use client"

import { useState } from "react"
import { TeosPageShell } from "@/components/teos-page-shell"
import { bankingStore, useBankingStore } from "@/lib/banking-store"
import { ConfettiCelebration } from "@/components/confetti-celebration"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Coins, Truck, TrendingUp } from "lucide-react"
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts"
import { useToast } from "@/hooks/use-toast"

const GOLD_PRICE_HISTORY = [
  { m: "Jul", p: 61 },
  { m: "Aug", p: 63 },
  { m: "Sep", p: 64 },
  { m: "Oct", p: 65.5 },
  { m: "Nov", p: 66.8 },
  { m: "Dec", p: 68 },
]

export function GoldVaultView() {
  const state = useBankingStore()
  const { toast } = useToast()
  const gv = state.v3.goldVault

  const [grams, setGrams] = useState("2")
  const [deliveryGrams, setDeliveryGrams] = useState("5")
  const [deliveryAddress, setDeliveryAddress] = useState("Zamalek Tower 14, Cairo, Egypt")
  const [showConfetti, setShowConfetti] = useState(false)

  const parsedGrams = Number.parseFloat(grams) || 1
  const totalPiValue = gv.gramsOwned * gv.pricePerGramPi

  return (
    <TeosPageShell>
      <ConfettiCelebration active={showConfetti} onComplete={() => setShowConfetti(false)} />

      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
                <Coins className="w-6 h-6 text-amber-500" />
                TEOS Gold Vault 2.0 — Physical Gold Bullion
              </h1>
              <Badge className="bg-amber-500 text-slate-950 font-semibold">Stored in {gv.vaultLocation}</Badge>
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              24K LBMA-audited gold reserves · 1 gram = {gv.pricePerGramPi} π · Insured worldwide physical delivery.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="border-amber-500/40 bg-amber-500/5">
            <CardContent className="pt-5">
              <p className="text-xs text-muted-foreground">My Physical Gold Holdings</p>
              <p className="text-3xl font-bold text-amber-600 dark:text-amber-400 mt-1">{gv.gramsOwned} grams</p>
              <p className="text-xs text-muted-foreground mt-1">24K Insured Custody</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-5">
              <p className="text-xs text-muted-foreground">Total Vault Value</p>
              <p className="text-3xl font-bold mt-1">{totalPiValue.toLocaleString()} π</p>
              <p className="text-xs text-emerald-600 mt-1">+8.4% 6-Month Gold Appreciation</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-5">
              <p className="text-xs text-muted-foreground">Vault Custody Facility</p>
              <p className="text-xl font-bold mt-2">{gv.vaultLocation}</p>
              <p className="text-xs text-muted-foreground mt-1">100% Proof of Reserves Audited</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Card className="lg:col-span-7">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-amber-500" />
                Live Gold Price (Pi per Gram)
              </CardTitle>
            </CardHeader>
            <CardContent className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={GOLD_PRICE_HISTORY}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="m" tick={{ fontSize: 12 }} />
                  <YAxis domain={[58, 72]} tick={{ fontSize: 12 }} tickFormatter={(v) => `${v}π`} />
                  <Tooltip formatter={(v: number) => [`${v} π/g`, "24K Gold"]} />
                  <Area type="monotone" dataKey="p" stroke="#F59E0B" fill="#F59E0B" fillOpacity={0.2} strokeWidth={2.5} />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card className="lg:col-span-5">
            <CardHeader>
              <CardTitle className="text-base">Buy / Sell Physical Gold</CardTitle>
              <CardDescription>Instant allocation at {gv.pricePerGramPi} π / gram</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label className="text-xs">Amount in Grams</Label>
                <Input type="number" step="0.5" min="0.5" value={grams} onChange={(e) => setGrams(e.target.value)} />
                <p className="text-xs text-muted-foreground mt-1">Value: {(parsedGrams * gv.pricePerGramPi).toFixed(2)} π</p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-semibold"
                  onClick={() => {
                    try {
                      bankingStore.buyGoldGrams(parsedGrams)
                      setShowConfetti(true)
                      toast({ title: `Bought ${parsedGrams}g Physical Gold!` })
                    } catch (err: any) {
                      toast({ title: "Buy Failed", description: err.message, variant: "destructive" })
                    }
                  }}
                >
                  Buy Gold
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    try {
                      bankingStore.sellGoldGrams(parsedGrams)
                      toast({ title: `Sold ${parsedGrams}g Gold for Pi!` })
                    } catch (err: any) {
                      toast({ title: "Sell Failed", description: err.message, variant: "destructive" })
                    }
                  }}
                >
                  Sell Gold
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Physical Delivery + History */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Card className="lg:col-span-5 border-[#593B8B]/25">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Truck className="w-4 h-4 text-[#593B8B]" />
                Request Physical Gold Delivery
              </CardTitle>
              <CardDescription>Insured courier within 7 days · Flat 5 π security fee</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <Label className="text-xs">Grams to Deliver</Label>
                <Input type="number" min="1" step="0.5" value={deliveryGrams} onChange={(e) => setDeliveryGrams(e.target.value)} />
              </div>
              <div>
                <Label className="text-xs">Shipping Address</Label>
                <Input value={deliveryAddress} onChange={(e) => setDeliveryAddress(e.target.value)} />
              </div>
              <Button
                className="w-full bg-[#593B8B] text-white"
                onClick={() => {
                  try {
                    const del = bankingStore.requestGoldDelivery(Number.parseFloat(deliveryGrams) || 1, deliveryAddress)
                    setShowConfetti(true)
                    toast({ title: "Gold Bar Shipment Scheduled!", description: `${del.grams}g · ${del.status}` })
                  } catch (err: any) {
                    toast({ title: "Request Failed", description: err.message, variant: "destructive" })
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
              {gv.history.map((h) => (
                <div key={h.id} className="rounded-lg border p-3 flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-sm">{h.action} {h.grams}g 24K Gold</p>
                    <p className="text-muted-foreground">{new Date(h.createdAt).toLocaleString()}</p>
                  </div>
                  <Badge variant="outline">{h.piValue} π</Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </TeosPageShell>
  )
}
