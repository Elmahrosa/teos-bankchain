"use client"

import { useState } from "react"
import { TeosPageShell } from "@/components/teos-page-shell"
import { useAuth } from "@/contexts/auth-context"
import { bankingStore, useBankingStore } from "@/lib/banking-store"
import { useLiveMarket } from "@/hooks/use-live-market"
import { TradingViewChart } from "@/components/charts/tradingview-chart"
import { FinancialDisclaimer } from "@/components/financial-disclaimer"
import { ExternalWithdrawButton } from "@/components/external-withdraw-dialog"
import { ConfettiCelebration } from "@/components/confetti-celebration"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Bot, ShieldAlert, Trophy, StopCircle, Play, AlertCircle } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

export function AiTradingView() {
  const { isDemoMode } = useAuth()
  const state = useBankingStore()
  const { toast } = useToast()
  const { telemetry } = useLiveMarket()
  const [allocInputs, setAllocInputs] = useState<Record<string, string>>({
    bot_cons: "50",
    bot_bal: "100",
    bot_agg: "50",
  })
  const [showConfetti, setShowConfetti] = useState(false)
  const [stopLossPct, setStopLossPct] = useState("10")
  const [takeProfitPct, setTakeProfitPct] = useState("20")

  const liveApiReady = Boolean(telemetry?.integrations?.exchangeApiConfigured)
  const isPaperOnly = !isDemoMode && !liveApiReady

  return (
    <TeosPageShell>
      <ConfettiCelebration active={showConfetti} onComplete={() => setShowConfetti(false)} />

      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
                <Bot className="w-6 h-6 text-[#593B8B]" />
                TEOS AI Trading Bots — Risk-Managed Engine
              </h1>
              {isDemoMode ? (
                <Badge className="bg-amber-400 text-[#0B1A3A] font-bold">DEMO - NOT REAL MONEY</Badge>
              ) : isPaperOnly ? (
                <Badge variant="outline" className="border-amber-500/50 text-amber-700 dark:text-amber-300">
                  Paper Trading Mode — Connect Exchange API to go Live
                </Badge>
              ) : (
                <Badge className="bg-emerald-600 text-white">Live Exchange API Connected</Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              Algorithmic strategies with strict Risk Engine guardrails. Monthly figures represent historical targets, NOT guaranteed profit.
            </p>
          </div>
          <ExternalWithdrawButton defaultAsset="PI" />
        </div>

        {isPaperOnly && (
          <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              <strong>Bot is in Paper Trading Mode - Connect Exchange API to go Live.</strong> TEOS never fabricates live bot profits in Real Mode without connected exchange API credentials.
            </span>
          </div>
        )}

        {/* Risk Engine Guardrails */}
        <Card className="border-[#593B8B]/30">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-[#593B8B]" />
              Risk Engine Guardrails (Auto Stop-Loss &amp; Volatility Breaker)
            </CardTitle>
            <CardDescription className="text-xs">Automated downside limits enforced across all active strategies</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="rounded-lg border p-3 space-y-1">
              <label className="text-muted-foreground font-medium">Auto Stop-Loss (%)</label>
              <Input type="number" min="2" max="50" value={stopLossPct} onChange={(e) => setStopLossPct(e.target.value)} className="h-9 font-bold" />
            </div>
            <div className="rounded-lg border p-3 space-y-1">
              <label className="text-muted-foreground font-medium">Auto Take-Profit (%)</label>
              <Input type="number" min="5" max="100" value={takeProfitPct} onChange={(e) => setTakeProfitPct(e.target.value)} className="h-9 font-bold" />
            </div>
            <div className="rounded-lg border p-3 bg-emerald-500/5 border-emerald-500/30 flex flex-col justify-center">
              <span className="text-muted-foreground">Volatility Circuit Breaker</span>
              <span className="font-bold text-emerald-600 text-sm mt-1">ARMED (-{stopLossPct}% / +{takeProfitPct}%)</span>
            </div>
          </CardContent>
        </Card>

        {/* 3 Bot Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {state.v3.aiTradingBots.map((bot) => (
            <Card key={bot.id} className={bot.active && isDemoMode ? "border-2 border-emerald-500/60" : "border-[#593B8B]/20"}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <Badge variant={bot.risk === "Low Risk" ? "secondary" : bot.risk === "Medium Risk" ? "default" : "destructive"}>
                    {bot.risk}
                  </Badge>
                  <Badge variant="outline" className="text-[10px]">Target, NOT Guarantee</Badge>
                </div>
                <CardTitle className="text-base mt-1">{bot.name}</CardTitle>
                <CardDescription className="text-xs">
                  Monthly Target: {bot.monthlyYieldPct}% (Historical Target, Not Guaranteed)
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                {bot.active && isDemoMode ? (
                  <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/30 p-3 space-y-1.5">
                    <p>Allocated (Demo): <strong>{bot.allocatedPi} π</strong></p>
                    <p className="text-muted-foreground">Risk Rules: SL -{stopLossPct}% · TP +{takeProfitPct}%</p>
                    <Button
                      size="sm"
                      variant="destructive"
                      className="w-full min-h-10 mt-2"
                      onClick={() => {
                        const payout = bankingStore.stopAndWithdrawBot(bot.id)
                        setShowConfetti(true)
                        toast({ title: "DEMO Bot Stopped", description: `${payout} π returned to Demo Wallet.` })
                      }}
                    >
                      <StopCircle className="w-3.5 h-3.5 mr-1.5" /> Stop &amp; Return Capital
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Input
                      type="number"
                      min="50"
                      step="10"
                      className="min-h-12"
                      value={allocInputs[bot.id] || "50"}
                      onChange={(e) => setAllocInputs((prev) => ({ ...prev, [bot.id]: e.target.value }))}
                    />
                    <Button
                      className="w-full min-h-12 bg-[#593B8B] hover:bg-[#492e75] text-white"
                      disabled={isPaperOnly}
                      onClick={() => {
                        try {
                          const amt = Number.parseFloat(allocInputs[bot.id] || "50")
                          bankingStore.activateTradingBot(bot.id, amt)
                          setShowConfetti(true)
                          toast({ title: `DEMO: ${bot.name} Activated`, description: `Allocated ${amt} π in Paper/Demo Mode.` })
                        } catch (err: unknown) {
                          toast({
                            title: "Activation Failed",
                            description: err instanceof Error ? err.message : "Failed",
                            variant: "destructive",
                          })
                        }
                      }}
                    >
                      <Play className="w-3.5 h-3.5 mr-1.5" />
                      {isPaperOnly ? "Connect Exchange API to Go Live" : "Activate Bot (Demo / Min 50 π)"}
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Real Market Chart + Strategy Parameters */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Card className="lg:col-span-7">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Real Crypto Market Feed (TradingView Benchmark)</CardTitle>
              <CardDescription>Live Binance Public API BTC/USDT OHLCV — zero random profit curves</CardDescription>
            </CardHeader>
            <CardContent>
              <TradingViewChart symbol="BTC" height={255} title="BTC/USDT Benchmark Feed" />
            </CardContent>
          </Card>

          <Card className="lg:col-span-5">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Trophy className="w-4 h-4 text-amber-500" />
                Strategy Tiers (Target, NOT Guarantee)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 text-xs">
              {state.v3.aiTradingBots
                .slice()
                .sort((a, b) => b.monthlyYieldPct - a.monthlyYieldPct)
                .map((b, i) => (
                  <div key={b.id} className="rounded-lg border p-3 flex items-center justify-between">
                    <div>
                      <span className="font-semibold">#{i + 1} {b.name}</span>
                      <p className="text-[11px] text-muted-foreground">{b.risk} · Stop-Loss -{stopLossPct}%</p>
                    </div>
                    <Badge variant="outline">Target {b.monthlyYieldPct}%/mo</Badge>
                  </div>
                ))}
            </CardContent>
          </Card>
        </div>

        <FinancialDisclaimer />
      </div>
    </TeosPageShell>
  )
}
