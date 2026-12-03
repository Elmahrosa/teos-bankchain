"use client"

import type React from "react"
import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { AppShell } from "@/components/app-shell"
import { useAuth } from "@/contexts/auth-context"
import { bankingStore, useBankingStore } from "@/lib/banking-store"
import { SiteFooter } from "@/components/site-footer"
import { ConfettiCelebration } from "@/components/confetti-celebration"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { FinancialDisclaimer } from "@/components/financial-disclaimer"
import { HeartHandshake, Utensils, Heart, Hash, ArrowLeft, Trophy, Sparkles } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

const DEMO_DONORS = [
  { rank: 1, handle: "@cairo_whale", amountPi: 250 },
  { rank: 2, handle: "@dubai_pioneer", amountPi: 185 },
  { rank: 3, handle: "@napa_alpha", amountPi: 140 },
  { rank: 4, handle: "@riyadh_merchant", amountPi: 110 },
  { rank: 5, handle: "@demo_user", amountPi: 25 },
]

export function ImpactView() {
  const { isAuthenticated, isDemoMode } = useAuth()
  const router = useRouter()
  const state = useBankingStore()
  const { toast } = useToast()

  const [campaign, setCampaign] = useState("TEOS Global Food & Medical Relief")
  const [amountPi, setAmountPi] = useState("5")
  const [showConfetti, setShowConfetti] = useState(false)

  const totalDonated = isDemoMode ? state.impactDonations.reduce((s, d) => s + d.amountPi, 0) : 0
  const totalMeals = isDemoMode ? state.impactDonations.reduce((s, d) => s + d.mealsFunded, 0) : 0
  const totalHearts = isDemoMode ? state.impactDonations.reduce((s, d) => s + d.heartsHelped, 0) : 0
  const charity2 = isDemoMode && state.v3?.charity2Pool
    ? state.v3.charity2Pool
    : {
        totalRaisedPi: 0,
        targets: [
          { id: "c2_gaza", title: "Gaza Food Relief", raisedPi: 0 },
          { id: "c2_egypt", title: "Egypt Orphans Support", raisedPi: 0 },
          { id: "c2_nigeria", title: "Nigeria School Fund", raisedPi: 0 },
        ],
      }

  const handleDonate = (e: React.FormEvent) => {
    e.preventDefault()
    if (!isAuthenticated) {
      toast({
        title: "Pi Login Required",
        description: "Login with Pi Wallet or Demo Mode to donate Pi and receive a blockchain receipt.",
      })
      router.push("/login")
      return
    }
    const amt = Number.parseFloat(amountPi)
    if (!Number.isFinite(amt) || amt <= 0) return
    try {
      const donation = bankingStore.donatePiImpact(campaign, amt)
      setShowConfetti(true)
      setTimeout(() => setShowConfetti(false), 3000)
      toast({
        title: isDemoMode ? "Demo Transaction Successful" : "OMNI PI Impact Verified!",
        description: `Donated ${amt} π (${donation.mealsFunded} meals funded). Hash: ${donation.txHash}`,
      })
    } catch (err: any) {
      toast({ title: "Donation Failed", description: err.message, variant: "destructive" })
    }
  }

  const handleCharity2Donate1Pi = (targetId: string, title: string) => {
    if (!isAuthenticated) {
      router.push("/login")
      return
    }
    try {
      bankingStore.donateCharity2(targetId, 1)
      setShowConfetti(true)
      setTimeout(() => setShowConfetti(false), 2600)
      toast({
        title: isDemoMode ? "Demo Transaction Successful" : "Thank You! +1 Pi Donated",
        description: `1 π routed transparently to ${title}.`,
      })
    } catch (err: any) {
      toast({ title: "Donation Failed", description: err.message, variant: "destructive" })
    }
  }

  const content = (
    <div className="space-y-6">
      <ConfettiCelebration active={showConfetti} />

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <HeartHandshake className="w-6 h-6 text-accent" />
            OMNI PI Social Impact &amp; Charity 2.0
          </h1>
          <p className="text-sm text-muted-foreground">
            Every Pi donation is publicly verifiable with cryptographic blockchain hashes
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/charity-bank">Open Global Charity Bank</Link>
          </Button>
          {!isAuthenticated && (
            <Button asChild variant="outline" size="sm">
              <Link href="/">
                <ArrowLeft className="w-4 h-4 mr-1.5" />
                Back Home
              </Link>
            </Button>
          )}
        </div>
      </div>

      {/* Charity 2.0 Live Allocation Tracker (1,250 Pi across Gaza / Egypt / Nigeria) */}
      <Card className="border-emerald-500/30 bg-emerald-500/5">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-600" />
                TEOS Charity 2.0 — Transparent Aid Pool
              </CardTitle>
              <CardDescription className="text-xs">Total Pi Raised Across Live Emergency Corridors</CardDescription>
            </div>
            <Badge className="bg-emerald-600 text-white text-sm font-bold tabular-nums px-3 py-1">
              {charity2.totalRaisedPi.toLocaleString()} π Raised
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {charity2.targets.map((tgt) => {
            const pct = Math.min(100, Math.round((tgt.raisedPi / 600) * 100))
            return (
              <div key={tgt.id} className="rounded-xl border bg-card p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-bold">{tgt.title}</p>
                  <Badge variant="secondary" className="tabular-nums font-bold">
                    {tgt.raisedPi} π
                  </Badge>
                </div>
                <Progress value={pct} className="h-2" />
                <Button
                  className="w-full min-h-12 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold"
                  onClick={() => handleCharity2Donate1Pi(tgt.id, tgt.title)}
                >
                  Donate 1 Pi
                </Button>
              </div>
            )
          })}
        </CardContent>
      </Card>

      {/* Public Transparency KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="border-primary/20">
          <CardContent className="pt-5 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">OMNI PI Pool Donated</p>
              <p className="text-2xl font-bold tabular-nums mt-1">{totalDonated.toLocaleString()} π</p>
            </div>
            <HeartHandshake className="w-7 h-7 text-primary" />
          </CardContent>
        </Card>
        <Card className="border-emerald-500/20">
          <CardContent className="pt-5 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Meals Funded</p>
              <p className="text-2xl font-bold tabular-nums mt-1 text-emerald-600">{totalMeals.toLocaleString()}</p>
            </div>
            <Utensils className="w-7 h-7 text-emerald-600" />
          </CardContent>
        </Card>
        <Card className="border-rose-500/20">
          <CardContent className="pt-5 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Hearts Helped</p>
              <p className="text-2xl font-bold tabular-nums mt-1 text-rose-500">{totalHearts.toLocaleString()}</p>
            </div>
            <Heart className="w-7 h-7 text-rose-500" />
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="text-base">Donate Pi via OMNI PI</CardTitle>
            <CardDescription>1 π funds ~10 verified community meals with instant blockchain receipt</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleDonate} className="space-y-4">
              <div className="space-y-1.5">
                <Label className="text-xs">Impact Campaign</Label>
                <Select value={campaign} onValueChange={setCampaign}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="OMNI PI Egypt & Global Food Relief">
                      OMNI PI Egypt &amp; Global Food Relief
                    </SelectItem>
                    <SelectItem value="Clean Water & Solar Clinics (MENA)">
                      Clean Water &amp; Solar Clinics (MENA)
                    </SelectItem>
                    <SelectItem value="Pi University Youth Scholarships">
                      Pi University Youth Scholarships
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Donation Amount (π)</Label>
                <Input
                  type="number"
                  min="0.5"
                  step="0.5"
                  value={amountPi}
                  onChange={(e) => setAmountPi(e.target.value)}
                  required
                />
              </div>
              <Button type="submit" className="w-full min-h-12 bg-primary text-primary-foreground">
                Donate {amountPi} π Now
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Hash className="w-4 h-4 text-primary" />
              Public Verifiable Blockchain Impact Ledger
            </CardTitle>
            <CardDescription>Immutable OMNI PI donation proofs</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {!isDemoMode ? (
              <div className="rounded-xl border border-dashed p-6 text-center text-xs text-muted-foreground">
                No verified real-mode donations logged yet. Connect Pi Wallet to donate transparently on-chain.
              </div>
            ) : (
              state.impactDonations.map((d) => (
                <div key={d.id} className="p-3 border rounded-lg flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <p className="font-semibold">
                      {d.donor} → {d.campaign}
                    </p>
                    <p className="font-mono text-muted-foreground">TxHash: {d.txHash}</p>
                  </div>
                  <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                    {d.amountPi} π · {d.mealsFunded} meals
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Donor Wall */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-500" />
              Verified Humanitarian Donor Wall
            </CardTitle>
            {isDemoMode && <Badge className="bg-amber-500 text-slate-950 font-bold">DEMO - NOT REAL MONEY</Badge>}
          </div>
        </CardHeader>
        <CardContent>
          {isDemoMode ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              {DEMO_DONORS.map((donor) => (
                <div key={donor.rank} className="rounded-lg border p-3 flex items-center justify-between text-xs">
                  <span className="font-semibold">
                    #{donor.rank} {donor.handle}
                  </span>
                  <Badge variant="secondary" className="tabular-nums font-bold">
                    {donor.amountPi} π
                  </Badge>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">
              No donor entries recorded yet in Real Mode. Verified Pi donors appear automatically after on-chain settlement.
            </p>
          )}
        </CardContent>
      </Card>

      <FinancialDisclaimer />
    </div>
  )

  if (isAuthenticated) {
    return <AppShell>{content}</AppShell>
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">{content}</main>
      <SiteFooter />
    </div>
  )
}
