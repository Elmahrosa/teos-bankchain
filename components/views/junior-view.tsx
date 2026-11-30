"use client"

import { TeosPageShell } from "@/components/teos-page-shell"
import { bankingStore, useBankingStore } from "@/lib/banking-store"
import { ConfettiCelebration } from "@/components/confetti-celebration"
import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Slider } from "@/components/ui/slider"
import { PiggyBank, CheckCircle2, XCircle, Sparkles, Shield } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

export function JuniorView() {
  const state = useBankingStore()
  const { toast } = useToast()
  const kid = state.v3.familyKids[0]
  const [showConfetti, setShowConfetti] = useState(false)

  if (!kid) return null

  return (
    <TeosPageShell>
      <ConfettiCelebration active={showConfetti} onComplete={() => setShowConfetti(false)} />

      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
                <PiggyBank className="w-6 h-6 text-pink-500" />
                TEOS Junior — Kid Savings &amp; Missions
              </h1>
              <Badge className="bg-emerald-600 text-white">Parent Protected</Badge>
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              Teaching Pioneers financial literacy through fun saving missions and guardian approvals.
            </p>
          </div>
        </div>

        {/* Piggy Bank Hero */}
        <Card className="bg-gradient-to-r from-[#593B8B]/15 via-pink-500/10 to-amber-500/10 border-[#593B8B]/30">
          <CardContent className="pt-6 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-pink-500/20 border border-pink-500/40 flex items-center justify-center animate-bounce">
                <PiggyBank className="w-9 h-9 text-pink-600 dark:text-pink-400" />
              </div>
              <div>
                <p className="text-xs font-semibold text-muted-foreground">{kid.name} ({kid.piUsername}) Piggy Bank</p>
                <p className="text-3xl font-extrabold text-[#593B8B] dark:text-[#c4a7f7] tabular-nums">{kid.balancePi.toFixed(2)} π</p>
                <p className="text-xs text-muted-foreground">Spent today: {kid.spentTodayPi} π / {kid.dailyLimitPi} π limit</p>
              </div>
            </div>
            <Button
              className="bg-[#593B8B] text-white"
              onClick={() => {
                try {
                  bankingStore.sendKidAllowance(kid.id, 2)
                  setShowConfetti(true)
                  toast({ title: "+2 π Allowance Added to Piggy Bank!" })
                } catch (err: any) {
                  toast({ title: "Error", description: err.message, variant: "destructive" })
                }
              }}
            >
              <Sparkles className="w-4 h-4 mr-1.5" /> Top Up +2 π Allowance
            </Button>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Missions */}
          <Card className="lg:col-span-6">
            <CardHeader>
              <CardTitle className="text-base">Junior Saving Missions</CardTitle>
              <CardDescription>Complete tasks to earn bonus Pi rewards</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {kid.missions.map((m) => (
                <div key={m.id} className="rounded-lg border p-3 text-xs flex items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-sm">{m.title}</p>
                    <p className="text-emerald-600 font-semibold">Reward: +{m.rewardPi} π</p>
                  </div>
                  {m.completed ? (
                    <Badge className="bg-emerald-600 text-white">Claimed</Badge>
                  ) : (
                    <Button
                      size="sm"
                      onClick={() => {
                        bankingStore.completeKidMission(kid.id, m.id)
                        setShowConfetti(true)
                        toast({ title: "Mission Completed!", description: `+${m.rewardPi} π added to ${kid.name}` })
                      }}
                    >
                      Claim +{m.rewardPi} π
                    </Button>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Parent Safety Controls + Shop Requests */}
          <Card className="lg:col-span-6">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Shield className="w-4 h-4 text-[#593B8B]" />
                Parent Safety &amp; Purchase Approvals
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between rounded-lg border p-3">
                <div>
                  <p className="text-sm font-medium">Block TEOS Shop Spending</p>
                  <p className="text-xs text-muted-foreground">Prevent unapproved marketplace purchases</p>
                </div>
                <Switch
                  checked={kid.blockShopSpending}
                  onCheckedChange={(v) => bankingStore.updateKidControls(kid.id, kid.dailyLimitPi, v)}
                />
              </div>

              <div className="space-y-2 rounded-lg border p-3">
                <div className="flex justify-between text-xs font-semibold">
                  <span>Daily Spending Limit</span>
                  <span>{kid.dailyLimitPi} π / day</span>
                </div>
                <Slider value={[kid.dailyLimitPi]} min={1} max={15} step={0.5} onValueChange={([v]) => bankingStore.updateKidControls(kid.id, v, kid.blockShopSpending)} />
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-muted-foreground">Pending Purchase Requests</p>
                {kid.pendingRequests.map((req) => (
                  <div key={req.id} className="rounded-lg border p-2.5 text-xs flex flex-wrap items-center justify-between gap-2">
                    <span>{req.item} ({req.amountPi} π)</span>
                    {req.status === "pending" ? (
                      <div className="flex gap-1.5">
                        <Button size="sm" className="h-7 bg-emerald-600 text-white" onClick={() => bankingStore.decideKidRequest(kid.id, req.id, true)}>
                          <CheckCircle2 className="w-3 h-3 mr-1" /> Approve
                        </Button>
                        <Button size="sm" variant="destructive" className="h-7" onClick={() => bankingStore.decideKidRequest(kid.id, req.id, false)}>
                          <XCircle className="w-3 h-3 mr-1" /> Decline
                        </Button>
                      </div>
                    ) : (
                      <Badge className="capitalize">{req.status}</Badge>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </TeosPageShell>
  )
}
