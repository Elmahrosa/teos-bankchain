"use client"

import type React from "react"
import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { AppShell } from "@/components/app-shell"
import { useAuth } from "@/contexts/auth-context"
import { bankingStore, useBankingStore } from "@/lib/banking-store"
import { SiteFooter } from "@/components/site-footer"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { HeartHandshake, Utensils, Heart, Hash, ArrowLeft } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

export function ImpactView() {
  const { isAuthenticated } = useAuth()
  const router = useRouter()
  const state = useBankingStore()
  const { toast } = useToast()

  const [campaign, setCampaign] = useState("OMNI PI Egypt & Indonesia Food Relief")
  const [amountPi, setAmountPi] = useState("5")

  const totalDonated = state.impactDonations.reduce((s, d) => s + d.amountPi, 0)
  const totalMeals = state.impactDonations.reduce((s, d) => s + d.mealsFunded, 0)
  const totalHearts = state.impactDonations.reduce((s, d) => s + d.heartsHelped, 0)

  const handleDonate = (e: React.FormEvent) => {
    e.preventDefault()
    if (!isAuthenticated) {
      toast({
        title: "Pi Login Required",
        description: "Login with Pi Wallet to donate Pi and receive an immutable blockchain receipt.",
      })
      router.push("/login")
      return
    }
    const amt = Number.parseFloat(amountPi)
    if (!Number.isFinite(amt) || amt <= 0) return
    try {
      const donation = bankingStore.donatePiImpact(campaign, amt)
      toast({
        title: "OMNI PI Impact Verified!",
        description: `Donated ${amt} π (${donation.mealsFunded} meals funded). Hash: ${donation.txHash}`,
      })
    } catch (err: any) {
      toast({ title: "Donation Failed", description: err.message, variant: "destructive" })
    }
  }

  const content = (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <HeartHandshake className="w-6 h-6 text-primary" />
            Pi Charity &amp; Social Impact (OMNI PI Transparent Ledger)
          </h1>
          <p className="text-sm text-muted-foreground">
            Every Pi donation is publicly verifiable with cryptographic blockchain hashes
          </p>
        </div>
        {!isAuthenticated && (
          <Button asChild variant="outline" size="sm">
            <Link href="/">
              <ArrowLeft className="w-4 h-4 mr-1.5" />
              Back Home
            </Link>
          </Button>
        )}
      </div>

      {/* Public Transparency KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="border-primary/20">
          <CardContent className="pt-5 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Total Pi Donated</p>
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
                    <SelectItem value="OMNI PI Egypt & Indonesia Food Relief">
                      OMNI PI Egypt &amp; Indonesia Food Relief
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
              <Button type="submit" className="w-full">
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
            {state.impactDonations.map((d) => (
              <div key={d.id} className="p-3 border rounded-lg flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <p className="font-semibold">
                    {d.donor} → {d.campaign}
                  </p>
                  <p className="font-mono text-muted-foreground">TxHash: {d.txHash}</p>
                </div>
                <div className="text-right">
                  <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                    {d.amountPi} π · {d.mealsFunded} meals
                  </Badge>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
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
