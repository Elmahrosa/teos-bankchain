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
import { Progress } from "@/components/ui/progress"
import { Input } from "@/components/ui/input"
import { HeartHandshake, Globe, Users } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

export function CharityBankView() {
  const { isDemoMode, isAuthenticated } = useAuth()
  const state = useBankingStore()
  const { toast } = useToast()
  const [customAmt, setCustomAmt] = useState<Record<string, string>>({})
  const [showConfetti, setShowConfetti] = useState(false)
  const [realDonations, setRealDonations] = useState<Record<string, number>>({})

  const campaigns = state.v3.charityBankCampaigns
  const totalRaised = isDemoMode
    ? campaigns.reduce((s, c) => s + c.raisedPi, 0)
    : Object.values(realDonations).reduce((s, v) => s + v, 0)
  const totalHelped = isDemoMode ? campaigns.reduce((s, c) => s + c.helpedCount, 0) : 0
  const activeRegions = new Set(campaigns.map((c) => c.region)).size

  const handleDonate = async (campaignId: string, title: string, amountPi: number) => {
    if (!isAuthenticated) {
      toast({
        title: "Connect Pi Wallet First",
        description: "Sign in with Pi Network or enter Demo Mode to donate.",
        variant: "destructive",
      })
      return
    }
    if (!isDemoMode) {
      if (!isPiBrowser() || !isPiBrowserEnvironment()) {
        toast({
          title: "Pi Browser Required",
          description: "Open TEOS BankChain in Pi Browser to send real Pi humanitarian donations.",
          variant: "destructive",
        })
        return
      }
      try {
        const res = await piPay(amountPi, `TEOS Charity Aid: ${title}`, { campaignId })
        setRealDonations((prev) => ({ ...prev, [campaignId]: (prev[campaignId] || 0) + amountPi }))
        setShowConfetti(true)
        toast({
          title: "Real Pi Humanitarian Donation Confirmed",
          description: `TxID: ${res.txid || res.paymentId}`,
        })
      } catch (err: unknown) {
        toast({
          title: "Donation Cancelled or Failed",
          description: err instanceof Error ? err.message : "Could not complete Pi donation.",
          variant: "destructive",
        })
      }
      return
    }

    try {
      bankingStore.donateCharityBank(campaignId, amountPi)
      setShowConfetti(true)
      toast({
        title: "DEMO - NOT REAL MONEY: Donation Simulated",
        description: `Simulated ${amountPi} π contribution to ${title}.`,
      })
    } catch (err: unknown) {
      toast({
        title: "Donation Failed",
        description: err instanceof Error ? err.message : "Could not record donation.",
        variant: "destructive",
      })
    }
  }

  return (
    <TeosPageShell>
      <ConfettiCelebration active={showConfetti} onComplete={() => setShowConfetti(false)} />

      <div className="space-y-6">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              <HeartHandshake className="w-6 h-6 text-rose-500" />
              TEOS Charity Bank — Global Humanitarian Relief
            </h1>
            {isDemoMode ? (
              <Badge className="bg-amber-400 text-[#0B1A3A] font-bold">DEMO - NOT REAL MONEY</Badge>
            ) : (
              <Badge className="bg-emerald-600 text-white">Real Pi SDK Donations</Badge>
            )}
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Transparent Pi humanitarian relief campaigns settled directly via Pi Network.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card className="border-rose-500/30 bg-rose-500/5">
            <CardContent className="pt-5">
              <p className="text-xs text-muted-foreground">
                {isDemoMode ? "Demo Simulated Donations" : "Your Verified On-Chain Donations"}
              </p>
              <p className="text-3xl font-bold text-rose-600 dark:text-rose-400 mt-1 tabular-nums">
                {totalRaised.toLocaleString()} π
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-5">
              <p className="text-xs text-muted-foreground">Beneficiaries Reached</p>
              <p className="text-3xl font-bold mt-1 flex items-center gap-2 tabular-nums">
                <Users className="w-6 h-6 text-[#593B8B]" />
                {isDemoMode ? totalHelped.toLocaleString() : "Audit Pending"}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-5">
              <p className="text-xs text-muted-foreground">Active Campaign Regions</p>
              <p className="text-3xl font-bold mt-1 flex items-center gap-2 tabular-nums">
                <Globe className="w-6 h-6 text-emerald-600" /> {activeRegions} Regions
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {campaigns.map((c) => {
            const displayRaised = isDemoMode ? c.raisedPi : realDonations[c.id] || 0
            const pct = Math.min(100, Math.round((displayRaised / c.goalPi) * 100))
            return (
              <Card key={c.id} className="border-[#593B8B]/20">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <Badge variant="outline">{c.region}</Badge>
                    <span className="text-xs text-emerald-600 font-semibold">
                      {isDemoMode ? `${c.helpedCount.toLocaleString()} helped (Demo)` : "Real Pi Escrow"}
                    </span>
                  </div>
                  <CardTitle className="text-base mt-1">{c.title}</CardTitle>
                  <CardDescription className="text-xs">
                    {displayRaised.toLocaleString()} π of {c.goalPi.toLocaleString()} π target ({pct}%)
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Progress value={pct} className="h-2.5" />
                  <div className="flex flex-wrap gap-2">
                    {[1, 5, 10].map((amt) => (
                      <Button key={amt} size="sm" variant="outline" className="min-h-12" onClick={() => handleDonate(c.id, c.title, amt)}>
                        {amt} π
                      </Button>
                    ))}
                    <div className="flex gap-1.5 flex-1 min-w-[140px]">
                      <Input
                        type="number"
                        min="1"
                        placeholder="Custom π"
                        className="min-h-12 text-xs"
                        value={customAmt[c.id] || ""}
                        onChange={(e) => setCustomAmt((prev) => ({ ...prev, [c.id]: e.target.value }))}
                      />
                      <Button
                        size="sm"
                        className="min-h-12 bg-rose-600 hover:bg-rose-700 text-white font-semibold"
                        onClick={() => handleDonate(c.id, c.title, Number.parseFloat(customAmt[c.id] || "2") || 2)}
                      >
                        Donate
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>

        <FinancialDisclaimer extraText="Humanitarian donations are peer-to-peer Pi transfers and non-refundable once confirmed on-chain." />
      </div>
    </TeosPageShell>
  )
}
