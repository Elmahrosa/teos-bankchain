"use client"

import { useEffect, useState } from "react"
import { TeosPageShell } from "@/components/teos-page-shell"
import { bankingStore, useBankingStore } from "@/lib/banking-store"
import { ConfettiCelebration } from "@/components/confetti-celebration"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Bot, TrendingUp, Trophy, StopCircle, Play } from "lucide-react"
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts"
import { useToast } from "@/hooks/use-toast"

const BOT_CURVE = [
  { d: "W1", cons: 102, bal: 104, agg: 108 },
  { d: "W2", cons: 104, bal: 108, agg: 114 },
  { d: "W3", cons: 106, bal: 111, agg: 121 },
  { d: "W4", cons: 108, bal: 115, agg: 130 },
]

export function AiTradingView() {
  const state = useBankingStore()
  const { toast } = useToast()
  const [allocInputs, setAllocInputs] = useState<Record<string, string>>({
    bot_cons: "50",
    bot_bal: "100",
    bot_agg: "50",
  })
  const [showConfetti, setShowConfetti] = useState(false)

  // Live profit ticking every 5 seconds for active bots
  useEffect(() => {
    const timer = setInterval(() => {
      bankingStore.tickTradingBots()
    }, 5000)
    return () => clearInterval(timer)
  }, [])

  return (
    <TeosPageShell>
      <ConfettiCelebration active={showConfetti} onComplete={() => setShowConfetti(false)} />

      <div className="space-y-6">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              <Bot className="w-6 h-6 text-[#593B8B]" />
              TEOS AI Trading Bots — Autonomous Yield Engine
            </h1>
            <Badge className="bg-emerald-600 text-white">Live 5s Profit Tick</Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Deploy algorithmic Pi liquidity strategies with Risk-Adjusted Bots (minimum 50 π allocation).
          </p>
        </div>

        {/* 3 Bot Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {state.v3.aiTradingBots.map((bot) => (
            <Card key={bot.id} className={bot.active ? "border-2 border-emerald-500/60" : "border-[#593B8B]/20"}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <Badge variant={bot.risk === "Low Risk" ? "secondary" : bot.risk === "Medium Risk" ? "default" : "destructive"}>
                    {bot.risk}
                  </Badge>
                  <span className="text-xs font-semibold text-emerald-600">Win Rate {bot.winRatePct}%</span>
                </div>
                <CardTitle className="text-base mt-1">{bot.name}</CardTitle>
                <CardDescription className="text-xs">Target Return: {bot.monthlyYieldPct}% / month</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                {bot.active ? (
                  <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/30 p-3 space-y-1">
                    <p>Allocated: <strong>{bot.allocatedPi} π</strong></p>
                    <p className="text-emerald-600 font-bold text-sm">Live Profit: +{bot.earnedProfitPi.toFixed(4)} π</p>
                    <Button
                      size="sm"
                      variant="destructive"
                      className="w-full mt-2"
                      onClick={() => {
                        const payout = bankingStore.stopAndWithdrawBot(bot.id)
                        setShowConfetti(true)
                        toast({ title: "Bot Stopped & Profit Withdrawn", description: `+${payout} π credited to Pi Wallet.` })
                      }}
                    >
                      <StopCircle className="w-3.5 h-3.5 mr-1.5" /> Stop &amp; Withdraw Profit
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Input
                      type="number"
                      min="50"
                      step="10"
                      value={allocInputs[bot.id] || "50"}
                      onChange={(e) => setAllocInputs((prev) => ({ ...prev, [bot.id]: e.target.value }))}
                    />
                    <Button
                      className="w-full bg-[#593B8B] hover:bg-[#492e75] text-white"
                      onClick={() => {
                        try {
                          const amt = Number.parseFloat(allocInputs[bot.id] || "50")
                          bankingStore.activateTradingBot(bot.id, amt)
                          setShowConfetti(true)
                          toast({ title: `${bot.name} Activated!`, description: `Allocated ${amt} π` })
                        } catch (err: any) {
                          toast({ title: "Activation Failed", description: err.message, variant: "destructive" })
                        }
                      }}
                    >
                      <Play className="w-3.5 h-3.5 mr-1.5" /> Activate Bot (Min 50 π)
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Performance Chart + Bot Leaderboard */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Card className="lg:col-span-7">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-600" />
                Backtested 30-Day Performance Index (Base 100)
              </CardTitle>
            </CardHeader>
            <CardContent className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={BOT_CURVE}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="d" />
                  <YAxis domain={[95, 135]} />
                  <Tooltip />
                  <Line type="monotone" dataKey="cons" name="Conservative" stroke="#10B981" strokeWidth={2} />
                  <Line type="monotone" dataKey="bal" name="Balanced" stroke="#593B8B" strokeWidth={2.5} />
                  <Line type="monotone" dataKey="agg" name="Aggressive" stroke="#F59E0B" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card className="lg:col-span-5">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Trophy className="w-4 h-4 text-amber-500" />
                Bot Yield Leaderboard
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 text-xs">
              {state.v3.aiTradingBots
                .slice()
                .sort((a, b) => b.monthlyYieldPct - a.monthlyYieldPct)
                .map((b, i) => (
                  <div key={b.id} className="rounded-lg border p-3 flex items-center justify-between">
                    <span className="font-semibold">#{i + 1} {b.name}</span>
                    <Badge variant="outline">{b.monthlyYieldPct}%/mo · {b.winRatePct}% Win</Badge>
                  </div>
                ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </TeosPageShell>
  )
}
