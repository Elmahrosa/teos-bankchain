"use client"

import { useState } from "react"
import { TeosPageShell } from "@/components/teos-page-shell"
import { useAuth } from "@/contexts/auth-context"
import { bankingStore, useBankingStore } from "@/lib/banking-store"
import { FinancialDisclaimer } from "@/components/financial-disclaimer"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Users, TrendingUp, Copy } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

export function CopyTradingView() {
  const { isDemoMode } = useAuth()
  const state = useBankingStore()
  const { toast } = useToast()
  const [allocMap, setAllocMap] = useState<Record<string, string>>({})

  const activeCopying = state.v3.copyTraders.filter((t) => t.copying)

  return (
    <TeosPageShell>
      <div className="space-y-6">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              <Copy className="w-6 h-6 text-accent" />
              TEOS Copy Trading — Mirror Top Pioneer Whales
            </h1>
            <Badge className="bg-emerald-600 text-white">Target Allocation Pools</Badge>
            {isDemoMode && <Badge className="bg-amber-400 text-[#0B1A3A] font-bold">DEMO - NOT REAL MONEY</Badge>}
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Automatically mirror trades of top-performing Pioneers with one-tap Stop Copying anytime.
          </p>
        </div>

        {/* Top 5 Traders */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {state.v3.copyTraders.map((tr) => (
            <Card key={tr.id} className={tr.copying ? "border-2 border-emerald-500/60" : "border-accent/20"}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base font-mono">{tr.handle}</CardTitle>
                  <Badge className="bg-emerald-600 text-white">+{tr.roiPct}% ROI</Badge>
                </div>
                <CardDescription className="text-xs flex items-center gap-2">
                  <Users className="w-3.5 h-3.5" /> {tr.followers.toLocaleString()} followers · Win Rate {tr.winRatePct}%
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                {!tr.copying ? (
                  <div className="flex gap-2">
                    <Input
                      type="number"
                      min="10"
                      step="10"
                      placeholder="50 π"
                      value={allocMap[tr.id] || "50"}
                      onChange={(e) => setAllocMap((prev) => ({ ...prev, [tr.id]: e.target.value }))}
                      className="h-9"
                    />
                    <Button
                      size="sm"
                      className="bg-primary hover:bg-primary/90 text-primary-foreground"
                      onClick={() => {
                        try {
                          const amt = Number.parseFloat(allocMap[tr.id] || "50") || 50
                          bankingStore.toggleCopyTrader(tr.id, amt)
                          toast({ title: `Now Copying ${tr.handle}!`, description: `Allocated ${amt} π` })
                        } catch (err: any) {
                          toast({ title: "Copy Failed", description: err.message, variant: "destructive" })
                        }
                      }}
                    >
                      Copy Trader
                    </Button>
                  </div>
                ) : (
                  <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/30 p-3 space-y-2">
                    <div className="flex justify-between">
                      <span>Allocated: <strong>{tr.allocatedPi} π</strong></span>
                      <span className="text-emerald-600 font-bold">PnL: +{tr.pnlPi} π</span>
                    </div>
                    <Button
                      size="sm"
                      variant="destructive"
                      className="w-full"
                      onClick={() => {
                        bankingStore.toggleCopyTrader(tr.id)
                        toast({ title: `Stopped Copying ${tr.handle}`, description: "Principal + PnL returned to wallet." })
                      }}
                    >
                      Stop Copying
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>

        {/* My Copying Portfolio */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-600" />
              My Active Copy Positions ({activeCopying.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            {activeCopying.length === 0 ? (
              <p className="text-muted-foreground py-4 text-center">You are not copying any trader yet.</p>
            ) : (
              activeCopying.map((tr) => (
                <div key={tr.id} className="rounded-lg border p-3 flex items-center justify-between">
                  <span className="font-mono font-bold text-sm">{tr.handle}</span>
                  <div className="flex items-center gap-4">
                    <span>Allocated: {tr.allocatedPi} π</span>
                    <Badge className="bg-emerald-600 text-white">+{tr.pnlPi} π PnL</Badge>
                  </div>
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
