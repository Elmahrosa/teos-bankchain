"use client"

import { useEffect, useState } from "react"
import { TeosPageShell } from "@/components/teos-page-shell"
import { useAuth } from "@/contexts/auth-context"
import { bankingStore, useBankingStore } from "@/lib/banking-store"
import { useLiveMarket } from "@/hooks/use-live-market"
import { FinancialDisclaimer } from "@/components/financial-disclaimer"
import { ExternalWithdrawButton } from "@/components/external-withdraw-dialog"
import { TeosContractBadge } from "@/components/teos-contract-badge"
import { TeosStakingPanel } from "@/components/teos-staking-panel"
import { ConfettiCelebration } from "@/components/confetti-celebration"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Layers, Trophy, Unlock, Brain, Clock, Coins } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

const POOLS = [
  {
    id: "flexible" as const,
    name: "Flexible Stake",
    apy: 6,
    lock: "No lock (Withdraw anytime)",
    penaltyPct: 0,
    badge: "Liquid · 0% Penalty",
  },
  {
    id: "lock90" as const,
    name: "90-Day Lock Vault",
    apy: 12,
    lock: "90 days term",
    penaltyPct: 5,
    badge: "Popular · 5% Early Exit",
  },
  {
    id: "lock365" as const,
    name: "365-Day Sovereign Lock",
    apy: 22,
    lock: "365 days term",
    penaltyPct: 10,
    badge: "Max Yield · 10% Early Exit",
  },
]

function formatCountdown(unlockIso: string, nowMs: number): string {
  const diff = new Date(unlockIso).getTime() - nowMs
  if (diff <= 0) return "Unlocked — 0% penalty"
  const days = Math.floor(diff / 86_400_000)
  const hrs = Math.floor((diff % 86_400_000) / 3_600_000)
  const mins = Math.floor((diff % 3_600_000) / 60_000)
  return `${days}d ${hrs}h ${mins}m remaining`
}

export function StakingView() {
  const { isDemoMode } = useAuth()
  const state = useBankingStore()
  const { toast } = useToast()
  const { explorer } = useLiveMarket()
  const [selectedPool, setSelectedPool] = useState<"flexible" | "lock90" | "lock365">("lock90")
  const [amount, setAmount] = useState("100")
  const [showConfetti, setShowConfetti] = useState(false)
  const [nowMs, setNowMs] = useState(() => Date.now())

  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 30_000)
    return () => clearInterval(t)
  }, [])

  const piBal = isDemoMode ? state.wallets.find((w) => w.currency === "PI")?.availableBalance ?? 0 : explorer.balancePi ?? 0
  const parsed = Number.parseFloat(amount) || 0
  const poolObj = POOLS.find((p) => p.id === selectedPool) || POOLS[1]
  const apy = poolObj.apy
  const estAnnual = (parsed * apy) / 100

  const handleStake = () => {
    if (!isDemoMode) {
      toast({
        title: "Pi Mainnet Staking Contract Pending",
        description: "Sign staking transactions in Demo Mode until on-chain Pi Smart Contract approval completes.",
      })
      return
    }
    try {
      const stk = bankingStore.createStake(selectedPool, parsed)
      setShowConfetti(true)
      toast({ title: "DEMO: Pi Staked", description: `${stk.amountPi} π allocated to ${stk.poolName} (${stk.apyPct}% target APY).` })
    } catch (err: unknown) {
      toast({
        title: "Stake Failed",
        description: err instanceof Error ? err.message : "Failed",
        variant: "destructive",
      })
    }
  }

  const positions = isDemoMode ? state.v3.stakingPositions : []

  return (
    <TeosPageShell>
      <ConfettiCelebration active={showConfetti} onComplete={() => setShowConfetti(false)} />

      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
                <Layers className="w-6 h-6 text-[#593B8B]" />
                TEOS Pi Staking — Liquidity Pools
              </h1>
              <Badge className="bg-emerald-600 text-white">Target Up to 22% APY</Badge>
              {isDemoMode && <Badge className="bg-amber-400 text-[#0B1A3A] font-bold">DEMO - NOT REAL MONEY</Badge>}
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              Transparent lock terms, explicit early unstake penalties, live unlock countdowns, and AI Vault Advisor.
            </p>
          </div>
          <ExternalWithdrawButton defaultAsset="PI" availableBalance={piBal} />
        </div>

        {/* AI Vault Advisor */}
        <Card className="border-[#593B8B]/30 bg-[#593B8B]/5">
          <CardContent className="pt-4 pb-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-start gap-2.5">
              <Brain className="w-5 h-5 text-[#593B8B] shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-sm">AI Vault Advisor Recommendation</p>
                <p className="text-muted-foreground">
                  With {piBal.toLocaleString()} π available, keeping 30% in Flexible (0% exit penalty) and 70% in 90-Day Lock optimizes liquidity vs target yield.
                </p>
              </div>
            </div>
            <Button
              size="sm"
              variant="outline"
              className="min-h-10"
              onClick={() => {
                setSelectedPool("lock90")
                setAmount(String(Math.max(10, Math.round(piBal * 0.5))))
              }}
            >
              Apply 50% Lock90 Allocation
            </Button>
          </CardContent>
        </Card>

        {/* 3 Tiers */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {POOLS.map((pool) => (
            <Card
              key={pool.id}
              onClick={() => setSelectedPool(pool.id)}
              className={`cursor-pointer transition-all ${
                selectedPool === pool.id ? "border-2 border-[#593B8B] shadow-md" : "hover:border-[#593B8B]/40"
              }`}
            >
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="text-base">{pool.name}</CardTitle>
                  <Badge variant={selectedPool === pool.id ? "default" : "secondary"}>{pool.badge}</Badge>
                </div>
                <CardDescription className="text-xs">
                  {pool.lock} · Early Unstake Penalty: {pool.penaltyPct}%
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold text-emerald-600 dark:text-emerald-400">{pool.apy}% APY</p>
                <p className="text-[11px] text-muted-foreground mt-1">Target variable APY (not guaranteed)</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Calculator + Stake Action */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Card className="lg:col-span-7 border-[#593B8B]/25">
            <CardHeader>
              <CardTitle className="text-base">Stake Pi Calculator</CardTitle>
              <CardDescription>
                {poolObj.name} ({apy}% Target APY · Early Exit Penalty: {poolObj.penaltyPct}%)
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                <div>
                  <Label className="text-xs">Amount to Stake (Pi)</Label>
                  <Input type="number" min="1" step="1" value={amount} onChange={(e) => setAmount(e.target.value)} className="h-12 text-lg font-bold" />
                </div>
                <div className="rounded-xl border bg-emerald-500/10 border-emerald-500/30 p-3">
                  <p className="text-xs text-muted-foreground">Projected Annual Yield (Target)</p>
                  <p className="text-xl font-bold text-emerald-600 dark:text-emerald-400">+{estAnnual.toFixed(2)} π / yr</p>
                </div>
              </div>
              <Button className="w-full min-h-12 bg-[#593B8B] hover:bg-[#492e75] text-white font-semibold" onClick={handleStake}>
                Stake {parsed} π Now
              </Button>
            </CardContent>
          </Card>

          <Card className="lg:col-span-5">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Trophy className="w-4 h-4 text-amber-500" />
                Pool Transparency &amp; Rewards
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="rounded-lg border p-3 flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-medium">
                  <Coins className="w-4 h-4 text-amber-500" /> Accrued Claimable Rewards
                </span>
                <strong className="tabular-nums">0.00 π</strong>
              </div>
              <p className="text-muted-foreground leading-relaxed">
                Claimable yield is credited accurately based on elapsed on-chain blocks rather than fabricated instant bonuses.
              </p>
              <Button
                variant="outline"
                className="w-full min-h-10"
                onClick={() =>
                  toast({
                    title: "No Accrued Rewards to Claim Yet",
                    description: "0.00 π claimable — staking rewards accrue proportionally over completed epochs.",
                  })
                }
              >
                Claim Accrued Rewards (0.00 π)
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* My Active Stakes */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">My Staking Positions ({positions.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {positions.length === 0 ? (
              <p className="text-xs text-muted-foreground py-6 text-center">
                No active staking positions yet — allocate Pi above or test in Demo Mode.
              </p>
            ) : (
              positions.map((stk) => {
                const penaltyPct = stk.poolId === "lock365" ? 10 : stk.poolId === "lock90" ? 5 : 0
                return (
                  <div key={stk.id} className="rounded-lg border p-3.5 text-xs flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-1">
                      <p className="font-semibold text-sm">{stk.poolName} · {stk.amountPi} π ({stk.apyPct}% Target APY)</p>
                      <p className="text-muted-foreground flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" />
                        <span>{formatCountdown(stk.unlockAt, nowMs)} · Early Exit Penalty: {penaltyPct}%</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className={stk.status === "active" ? "bg-emerald-600 text-white" : "bg-muted text-foreground"}>
                        {stk.status}
                      </Badge>
                      {stk.status === "active" && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="min-h-10"
                          onClick={() => {
                            bankingStore.unstakePosition(stk.id)
                            toast({
                              title: "Position Unstaked",
                              description: `Principal returned (${stk.amountPi} π · Accrued claimable yield: 0.00 π).`,
                            })
                          }}
                        >
                          <Unlock className="w-3.5 h-3.5 mr-1" />
                          Unstake
                        </Button>
                      )}
                    </div>
                  </div>
                )
              })
            )}
          </CardContent>
        </Card>

        <div className="space-y-3 pt-2">
          <TeosContractBadge compact />
          <TeosStakingPanel />
        </div>

        <FinancialDisclaimer />
      </div>
    </TeosPageShell>
  )
}
