"use client"

import { useState } from "react"
import { TeosPageShell } from "@/components/teos-page-shell"
import { bankingStore, useBankingStore } from "@/lib/banking-store"
import { ConfettiCelebration } from "@/components/confetti-celebration"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Gamepad2, Coins, Building2, Sparkles, Trophy, RotateCw } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

const TOP_PLAYERS = [
  { rank: 1, handle: "@cairo_whale", score: "184.20 π" },
  { rank: 2, handle: "@dubai_pioneer", score: "142.80 π" },
  { rank: 3, handle: "@demo_user", score: "Live Sync" },
]

export function GameView() {
  const state = useBankingStore()
  const { toast } = useToast()
  const g = state.v3.gameState
  const [spinning, setSpinning] = useState(false)
  const [showConfetti, setShowConfetti] = useState(false)

  const handleSpin = () => {
    setSpinning(true)
    setTimeout(() => {
      const won = bankingStore.spinWheelReward()
      setSpinning(false)
      setShowConfetti(true)
      toast({ title: `Wheel Reward: ${won.label}!`, description: `+${won.rewardPi} π added to your wallet.` })
    }, 900)
  }

  return (
    <TeosPageShell>
      <ConfettiCelebration active={showConfetti} onComplete={() => setShowConfetti(false)} />

      <div className="space-y-6">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              <Gamepad2 className="w-6 h-6 text-[#593B8B]" />
              TEOS Games — Play &amp; Earn Real Pi Rewards
            </h1>
            <Badge className="bg-amber-500 text-slate-950 font-semibold">3 Mini-Games</Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Tap to mine Pi, build virtual RWA Tycoon properties, and spin the Daily Wheel of Fortune.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Game 1: Pi Clicker */}
          <Card className="border-[#593B8B]/30 flex flex-col">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Coins className="w-4 h-4 text-amber-500" />
                1. Pi Coin Clicker
              </CardTitle>
              <CardDescription>+0.01 π per tap directly into your Pi Wallet</CardDescription>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col items-center justify-center space-y-4">
              <button
                type="button"
                onClick={() => bankingStore.recordGameClick()}
                className="w-28 h-28 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950 font-extrabold text-4xl shadow-lg active:scale-95 transition-transform flex items-center justify-center border-4 border-amber-200 cursor-pointer"
              >
                π
              </button>
              <div className="text-center text-xs space-y-1">
                <p className="font-bold text-sm">{g.clickCount} Taps Completed</p>
                <p className="text-emerald-600 font-semibold">Total Earned: +{g.clickPiEarned.toFixed(2)} π</p>
              </div>
            </CardContent>
          </Card>

          {/* Game 2: RWA Tycoon */}
          <Card className="border-emerald-500/30 flex flex-col">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Building2 className="w-4 h-4 text-emerald-600" />
                2. RWA Property Tycoon
              </CardTitle>
              <CardDescription>Expand Global RWA units &amp; harvest passive Pi yield</CardDescription>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col justify-between space-y-4 text-xs">
              <div className="rounded-lg border bg-muted/40 p-3.5 space-y-1">
                <p>Owned Tycoon Units: <strong className="text-base">{g.tycoonUnits}</strong></p>
                <p className="text-emerald-600 font-semibold">Harvest Rate: +{(g.tycoonUnits * 0.15).toFixed(2)} π / harvest</p>
                <p className="text-muted-foreground">Total Harvested: {g.tycoonCollectedPi.toFixed(2)} π</p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    try {
                      bankingStore.buyTycoonUnit()
                      toast({ title: "New Tycoon Unit Built!", description: "-5 π invested" })
                    } catch (err: any) {
                      toast({ title: "Insufficient Pi", description: err.message, variant: "destructive" })
                    }
                  }}
                >
                  Build Unit (5 π)
                </Button>
                <Button
                  className="bg-emerald-600 hover:bg-emerald-700 text-white"
                  onClick={() => {
                    const y = bankingStore.collectTycoonYield()
                    toast({ title: `Harvested +${y} π!` })
                  }}
                >
                  Collect Yield
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Game 3: Wheel of Fortune */}
          <Card className="border-amber-500/30 flex flex-col">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-500" />
                3. Wheel of Pi Fortune
              </CardTitle>
              <CardDescription>Win 0.1 π, 0.5 π, 1 π, or 5 π Mega Spin!</CardDescription>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col items-center justify-between space-y-4">
              <div
                className={`w-28 h-28 rounded-full border-4 border-[#593B8B] bg-gradient-to-tr from-[#593B8B] via-amber-500 to-emerald-500 flex items-center justify-center text-white font-bold text-xs text-center p-2 ${
                  spinning ? "animate-spin" : ""
                }`}
              >
                {spinning ? "SPINNING..." : g.lastSpinReward || "0.1 - 5 π"}
              </div>
              <Button className="w-full bg-[#593B8B] hover:bg-[#492e75] text-white" disabled={spinning} onClick={handleSpin}>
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
              TEOS Game Leaderboard
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            {TOP_PLAYERS.map((p) => (
              <div key={p.rank} className="rounded-lg border p-3 flex items-center justify-between">
                <span className="font-mono font-bold">#{p.rank} {p.handle}</span>
                <Badge variant="outline">{p.handle === "@demo_user" ? `${(g.clickPiEarned + g.tycoonCollectedPi).toFixed(2)} π` : p.score}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </TeosPageShell>
  )
}
