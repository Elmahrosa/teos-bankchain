"use client"

import { useState } from "react"
import { TeosPageShell } from "@/components/teos-page-shell"
import { bankingStore, useBankingStore, type LaunchpadProject } from "@/lib/banking-store"
import { FinancialDisclaimer } from "@/components/financial-disclaimer"
import { ConfettiCelebration } from "@/components/confetti-celebration"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Rocket, Sparkles } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

export function LaunchpadView() {
  const state = useBankingStore()
  const { toast } = useToast()
  const [selected, setSelected] = useState<LaunchpadProject | null>(null)
  const [investPi, setInvestPi] = useState("25")
  const [showConfetti, setShowConfetti] = useState(false)

  const handleInvest = (e: React.FormEvent) => {
    e.preventDefault()
    if (!selected) return
    const amt = Number.parseFloat(investPi)
    if (!Number.isFinite(amt) || amt <= 0) return
    try {
      bankingStore.investLaunchpad(selected.id, amt)
      setShowConfetti(true)
      toast({ title: `Invested ${amt} π in ${selected.name}!`, description: "+15 XP earned · Equity tokens reserved." })
      setSelected(null)
    } catch (err: any) {
      toast({ title: "Investment Failed", description: err.message, variant: "destructive" })
    }
  }

  return (
    <TeosPageShell>
      <ConfettiCelebration active={showConfetti} onComplete={() => setShowConfetti(false)} />

      <div className="space-y-6">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              <Rocket className="w-6 h-6 text-[#593B8B]" />
              TEOS Launchpad — Early Pi Startup Investments
            </h1>
            <Badge className="bg-amber-500 text-slate-950 font-bold">Vetted Pi Ecosystem</Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Back high-impact Pi Network startups early with transparent funding milestones.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {state.v3.launchpadProjects.map((proj) => {
            const pct = Math.min(100, Math.round((proj.raisedPi / proj.targetPi) * 100))
            return (
              <Card key={proj.id} className="flex flex-col border-[#593B8B]/25">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <Badge variant="outline">{proj.category}</Badge>
                    <Badge className="bg-emerald-600 text-white">{pct}% Funded</Badge>
                  </div>
                  <CardTitle className="text-lg mt-1">{proj.name}</CardTitle>
                  <CardDescription className="text-xs">{proj.summary}</CardDescription>
                </CardHeader>
                <CardContent className="mt-auto space-y-4">
                  <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between font-semibold">
                      <span>{proj.raisedPi.toLocaleString()} π raised</span>
                      <span className="text-muted-foreground">Goal: {proj.targetPi.toLocaleString()} π</span>
                    </div>
                    <Progress value={pct} className="h-2.5" />
                  </div>
                  <div className="rounded-lg bg-muted/40 px-3 py-2 text-xs flex justify-between">
                    <span>My Investment:</span>
                    <strong className="text-[#593B8B] dark:text-[#c4a7f7]">{proj.userInvestedPi} π</strong>
                  </div>
                  <Button className="w-full bg-[#593B8B] hover:bg-[#492e75] text-white" onClick={() => setSelected(proj)}>
                    <Sparkles className="w-4 h-4 mr-1.5" /> Invest with Pi
                  </Button>
                </CardContent>
              </Card>
            )
          })}
        </div>

        <FinancialDisclaimer />
      </div>

      <Dialog open={Boolean(selected)} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Back {selected?.name} ({selected?.category})</DialogTitle>
            <DialogDescription>{selected?.summary}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleInvest} className="space-y-3">
            <div>
              <Label className="text-xs">Investment Amount (Pi)</Label>
              <Input type="number" min="1" step="1" value={investPi} onChange={(e) => setInvestPi(e.target.value)} required />
            </div>
            <Button type="submit" className="w-full bg-[#593B8B] text-white">
              Confirm Investment in {selected?.name}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </TeosPageShell>
  )
}
