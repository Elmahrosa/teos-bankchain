"use client"

import { useState } from "react"
import { TeosPageShell } from "@/components/teos-page-shell"
import { bankingStore, useBankingStore } from "@/lib/banking-store"
import { useAuth } from "@/contexts/auth-context"
import { FinancialDisclaimer } from "@/components/financial-disclaimer"
import { ConfettiCelebration } from "@/components/confetti-celebration"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Gamepad2, Coins, Building2, Sparkles, Trophy, RotateCw } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

export function GameView() {
  const { isDemoMode } = useAuth()
  const state = useBankingStore()
  const { toast } = useToast()
  const g = state.v3.gameState
  const [spinning, setSpinning] = useState(false)
  const [showConfetti, setShowConfetti] = useState(false)

  const handleSpin = () => {
    if (!isDemoMode) {
      toast({
        title: "Demo Simulation Only",
        description: "Switch to Demo Mode to play reward mini-games (no real Pi is minted from clicks).",
      })
      return
    }
    setSpinning(true)
    setTimeout(() => {
      const won = bankingStore.spinWheelReward()
      setSpinning(false)
      setShowConfetti(true)
      toast({ title: `DEMO Wheel Reward: ${won.label}`, description: `+${won.rewardPi} demo π added.` })
    }, 900)
  }

  return (
    <TeosPageShell>
      <ConfettiCelebration active={showConfetti} onComplete={() => setShowConfetti(false)} />

      <div className="space-y-6">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              <Gamepad2 className="w-6 h-6 text-[#593B8B]" />
              TEOS Games — Pioneer Arcade
            </h1>
            <Badge className="bg-amber-400 text-[#0B1A3A] font-bold">
              {isDemoMode ? "DEMO - NOT REAL MONEY" : "ARCADE SIMULATION"}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Interactive financial literacy &amp; RWA tycoon simulation mini-games. Demo credits are not real Pi.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <Card className="border-[#593B8B]/30 flex flex-col">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Coins className="w-4 h-4 text-amber-500" />
                1. Pi Coin Clicker
              </CardTitle>
              <CardDescription>+0.01 demo π per tap in Demo Mode</CardDescription>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col items-center justify-center space-y-4">
              <button
                type="button"
                onClick={() => {
                  if (!isDemoMode) {
                    toast({ title: "Demo Mode Required", description: "Enter Demo Mode to earn demo clicker credits." })
                    return
                  }
                  bankingStore.recordGameClick()
                }}
                className="w-28 h-28 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950 font-extrabold text-4xl shadow-lg active:scale-95 transition-transform flex items-center justify-center border-4 border-amber-200 cursor-pointer"
              >
                π
              </button>
              <div className="text-center text-xs space-y-1">
                <p className="font-bold text-sm">{isDemoMode ? g.clickCount : 0} Taps Completed</p>
                <p className="text-emerald-600 font-semibold">
                  Demo Earned: +{isDemoMode ? g.clickPiEarned.toFixed(2) : "0.00"} π
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="border-emerald-500/30 flex flex-col">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Building2 className="w-4 h-4 text-emerald-600" />
                2. RWA Property Tycoon
              </CardTitle>
              <CardDescription>Simulated RWA Tycoon game units</CardDescription>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col justify-between space-y-4 text-xs">
              <div className="rounded-lg border bg-muted/40 p-3.5 space-y-1">
                <p>Owned Tycoon Units: <strong className="text-base">{isDemoMode ? g.tycoonUnits : 0}</strong></p>
                <p className="text-emerald-600 font-semibold">
                  Demo Harvest: +{isDemoMode ? (g.tycoonUnits * 0.15).toFixed(2) : "0.00"} π / harvest
                </p>
                <p className="text-muted-foreground">Total Harvested: {isDemoMode ? g.tycoonCollectedPi.toFixed(2) : "0.00"} π</p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant="outline"
                  className="min-h-12"
                  disabled={!isDemoMode}
                  onClick={() => {
                    try {
                      bankingStore.buyTycoonUnit()
                      toast({ title: "New Demo Tycoon Unit Built", description: "-5 demo π invested" })
                    } catch (err: unknown) {
                      toast({ title: "Insufficient Demo Pi", description: err instanceof Error ? err.message : "Failed.", variant: "destructive" })
                    }
                  }}
                >
                  Build Unit (5 π)
                </Button>
                <Button
                  className="min-h-12 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                  disabled={!isDemoMode}
                  onClick={() => {
                    const y = bankingStore.collectTycoonYield()
                    toast({ title: `Harvested +${y} demo π!` })
                  }}
                >
                  Collect Yield
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="border-amber-500/30 flex flex-col">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-500" />
                3. Wheel of Pi Fortune
              </CardTitle>
              <CardDescription>Spin for Demo Pi rewards in Demo Mode</CardDescription>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col items-center justify-between space-y-4">
              <div
                className={`w-28 h-28 rounded-full border-4 border-[#593B8B] bg-gradient-to-tr from-[#593B8B] via-amber-500 to-emerald-500 flex items-center justify-center text-white font-bold text-xs text-center p-2 ${
                  spinning ? "animate-spin" : ""
                }`}
              >
                {spinning ? "SPINNING..." : isDemoMode ? g.lastSpinReward || "0.1 - 5 π" : "DEMO ONLY"}
              </div>
              <Button className="w-full min-h-12 bg-[#593B8B] hover:bg-[#492e75] text-white font-semibold" disabled={spinning} onClick={handleSpin}>
                <RotateCw className={`w-4 h-4 mr-1.5 ${spinning ? "animate-spin" : ""}`} />
                {spinning ? "Spinning Wheel..." : "Spin Wheel Now"}
              </Button>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-500" />
              TEOS Game Session Score
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            <div className="rounded-lg border p-3 flex items-center justify-between">
              <span className="font-mono font-bold">{isDemoMode ? "@demo_user (Session)" : "Connect Demo Mode to Play"}</span>
              <Badge variant="outline">
                {isDemoMode ? `${(g.clickPiEarned + g.tycoonCollectedPi).toFixed(2)} Demo π` : "0.00 π"}
              </Badge>
            </div>
          </CardContent>
        </Card>

        <FinancialDisclaimer extraText="Mini-game rewards operate strictly as non-withdrawable Demo Mode simulation credits." />
      </div>
    </TeosPageShell>
  )
}
