"use client"

import { useState } from "react"
import { TeosPageShell } from "@/components/teos-page-shell"
import { bankingStore, useBankingStore } from "@/lib/banking-store"
import { useAuth } from "@/contexts/auth-context"
import { isPiBrowser, isPiBrowserEnvironment, piPay } from "@/src/pi"
import { FinancialDisclaimer } from "@/components/financial-disclaimer"
import { ConfettiCelebration } from "@/components/confetti-celebration"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Crown, CheckCircle2, Sparkles } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

const BENEFITS = [
  { feature: "TEOS Exchange Fee", free: "0.1% per swap", pro: "0.05% (50% Discount)" },
  { feature: "Pi Staking Pool Tier", free: "Standard Pools", pro: "Priority Allocation + Bonus" },
  { feature: "TEOS Shop Cashback", free: "1% Cashback", pro: "Priority Cashback Events" },
  { feature: "TEOS AI Banker", free: "Standard Queue", pro: "24/7 Priority AI + Voice Mode" },
  { feature: "Metaverse VIP Lounge", free: "Lobby Access", pro: "Gold VIP Lounge + Badge" },
]

export function ProView() {
  const { isDemoMode, isAuthenticated } = useAuth()
  const state = useBankingStore()
  const { toast } = useToast()
  const [showConfetti, setShowConfetti] = useState(false)
  const isPro = isDemoMode && state.v3.proMembership.isPro

  const handleUpgrade = async () => {
    if (!isAuthenticated) {
      toast({ title: "Connect Pi Wallet First", description: "Sign in with Pi Network or Demo Mode.", variant: "destructive" })
      return
    }
    if (!isDemoMode) {
      if (!isPiBrowser() || !isPiBrowserEnvironment()) {
        toast({
          title: "Pi Browser Required",
          description: "Open TEOS BankChain in Pi Browser to subscribe to TEOS PRO (10 π) via Pi SDK.",
          variant: "destructive",
        })
        return
      }
      try {
        const res = await piPay(10, "TEOS PRO Monthly Membership")
        setShowConfetti(true)
        toast({ title: "TEOS PRO Subscription Submitted", description: `TxID: ${res.txid || res.paymentId}` })
      } catch (err: unknown) {
        toast({ title: "Payment Cancelled", description: err instanceof Error ? err.message : "Failed.", variant: "destructive" })
      }
      return
    }

    try {
      bankingStore.upgradeToPro()
      setShowConfetti(true)
      toast({ title: "DEMO - NOT REAL MONEY: TEOS PRO Activated", description: "Gold Crown Badge activated in Demo Mode." })
    } catch (err: unknown) {
      toast({ title: "Upgrade Failed", description: err instanceof Error ? err.message : "Failed.", variant: "destructive" })
    }
  }

  return (
    <TeosPageShell>
      <ConfettiCelebration active={showConfetti} onComplete={() => setShowConfetti(false)} />

      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
                <Crown className="w-6 h-6 text-amber-500" />
                TEOS PRO — Sovereign Pioneer Membership
              </h1>
              {isDemoMode && <Badge className="bg-amber-400 text-[#0B1A3A] font-bold">DEMO - NOT REAL MONEY</Badge>}
              <Badge className={isPro ? "bg-amber-500 text-slate-950 font-bold" : "bg-primary text-primary-foreground"}>
                {isPro ? "PRO ACTIVE" : "10 π / month"}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              Unlock lowest exchange fees, VIP Metaverse Lounge, and Gold Crown Badge.
            </p>
          </div>
        </div>

        <Card className="border-amber-500/40 bg-gradient-to-br from-[#0B1A3A] to-accent text-white">
          <CardContent className="pt-6 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <Badge className="bg-amber-400 text-slate-950 font-bold">GOLD CROWN TIER</Badge>
              <h2 className="text-2xl font-bold mt-1">10 π / month — Cancel Anytime</h2>
              <p className="text-xs text-white/80">
                {isPro
                  ? `Demo active until ${state.v3.proMembership.renewDate}`
                  : isDemoMode
                    ? "Simulate instant upgrade from Demo Pi balance."
                    : "Pay directly via official Pi Network SDK inside Pi Browser."}
              </p>
            </div>
            {isPro ? (
              <Badge className="bg-emerald-500 text-white px-4 py-2 text-sm">
                <CheckCircle2 className="w-4 h-4 mr-1.5" /> PRO Member Active
              </Badge>
            ) : (
              <Button size="lg" className="min-h-12 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold" onClick={handleUpgrade}>
                <Sparkles className="w-4 h-4 mr-1.5" /> Upgrade to TEOS PRO (10 π)
              </Button>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Free Pioneer vs TEOS PRO Comparison</CardTitle>
            <CardDescription>Full transparency across TEOS financial rails</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            <div className="grid grid-cols-3 font-semibold text-muted-foreground px-3 py-1">
              <span>Benefit</span>
              <span>Free Tier</span>
              <span className="text-amber-600 dark:text-amber-400">TEOS PRO</span>
            </div>
            {BENEFITS.map((b) => (
              <div key={b.feature} className="grid grid-cols-3 items-center rounded-lg border p-3">
                <span className="font-semibold">{b.feature}</span>
                <span className="text-muted-foreground">{b.free}</span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">{b.pro}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <FinancialDisclaimer />
      </div>
    </TeosPageShell>
  )
}
