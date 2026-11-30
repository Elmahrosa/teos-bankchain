"use client"

import { useState } from "react"
import { TeosPageShell } from "@/components/teos-page-shell"
import { bankingStore, useBankingStore } from "@/lib/banking-store"
import { ConfettiCelebration } from "@/components/confetti-celebration"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Input } from "@/components/ui/input"
import { HeartHandshake, Globe, Users } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

export function CharityBankView() {
  const state = useBankingStore()
  const { toast } = useToast()
  const [customAmt, setCustomAmt] = useState<Record<string, string>>({})
  const [showConfetti, setShowConfetti] = useState(false)

  const totalRaised = state.v3.charityBankCampaigns.reduce((s, c) => s + c.raisedPi, 0)
  const totalHelped = state.v3.charityBankCampaigns.reduce((s, c) => s + c.helpedCount, 0)

  const handleDonate = (campaignId: string, title: string, amountPi: number) => {
    try {
      bankingStore.donateCharityBank(campaignId, amountPi)
      setShowConfetti(true)
      toast({ title: "Thank You, Humanitarian Pioneer!", description: `Donated ${amountPi} π to ${title}.` })
    } catch (err: any) {
      toast({ title: "Donation Failed", description: err.message, variant: "destructive" })
    }
  }

  return (
    <TeosPageShell>
      <ConfettiCelebration active={showConfetti} onComplete={() => setShowConfetti(false)} />

      <div className="space-y-6">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              <HeartHandshake className="w-6 h-6 text-rose-500" />
              TEOS Charity Bank — Global Humanitarian Relief
            </h1>
            <Badge className="bg-emerald-600 text-white">100% On-Chain Audit</Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Direct zero-fee Pi humanitarian distribution verified alongside OMNI PI Ledger.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card className="border-rose-500/30 bg-rose-500/5">
            <CardContent className="pt-5">
              <p className="text-xs text-muted-foreground">Total Pi Donated</p>
              <p className="text-3xl font-bold text-rose-600 dark:text-rose-400 mt-1">{totalRaised.toLocaleString()} π</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-5">
              <p className="text-xs text-muted-foreground">People Helped</p>
              <p className="text-3xl font-bold mt-1 flex items-center gap-2">
                <Users className="w-6 h-6 text-[#593B8B]" /> {totalHelped.toLocaleString()}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-5">
              <p className="text-xs text-muted-foreground">Active Countries Reached</p>
              <p className="text-3xl font-bold mt-1 flex items-center gap-2">
                <Globe className="w-6 h-6 text-emerald-600" /> 12 Countries
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {state.v3.charityBankCampaigns.map((c) => {
            const pct = Math.min(100, Math.round((c.raisedPi / c.goalPi) * 100))
            return (
              <Card key={c.id} className="border-[#593B8B]/20">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <Badge variant="outline">{c.region}</Badge>
                    <span className="text-xs text-emerald-600 font-semibold">{c.helpedCount.toLocaleString()} helped</span>
                  </div>
                  <CardTitle className="text-base mt-1">{c.title}</CardTitle>
                  <CardDescription className="text-xs">
                    {c.raisedPi.toLocaleString()} π raised of {c.goalPi.toLocaleString()} π goal ({pct}%)
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Progress value={pct} className="h-2.5" />
                  <div className="flex flex-wrap gap-2">
                    {[1, 5, 10].map((amt) => (
                      <Button key={amt} size="sm" variant="outline" onClick={() => handleDonate(c.id, c.title, amt)}>
                        {amt} π
                      </Button>
                    ))}
                    <div className="flex gap-1.5 flex-1 min-w-[140px]">
                      <Input
                        type="number"
                        min="1"
                        placeholder="Custom π"
                        className="h-9 text-xs"
                        value={customAmt[c.id] || ""}
                        onChange={(e) => setCustomAmt((prev) => ({ ...prev, [c.id]: e.target.value }))}
                      />
                      <Button
                        size="sm"
                        className="bg-rose-600 hover:bg-rose-700 text-white"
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
      </div>
    </TeosPageShell>
  )
}
