"use client"

import { useState } from "react"
import { TeosPageShell } from "@/components/teos-page-shell"
import { bankingStore, useBankingStore } from "@/lib/banking-store"
import { ConfettiCelebration } from "@/components/confetti-celebration"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Layers, Trophy, Unlock } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

const POOLS = [
  { id: "flexible" as const, name: "Flexible Stake", apy: 6, lock: "No lock (Withdraw anytime)", badge: "Liquid" },
  { id: "lock90" as const, name: "90-Day Lock Vault", apy: 12, lock: "90 days term", badge: "Popular" },
  { id: "lock365" as const, name: "365-Day Sovereign Lock", apy: 22, lock: "365 days term", badge: "Max Yield" },
]

const TOP_STAKERS = [
  { rank: 1, handle: "@founder_pi", staked: 35000, apy: "22%" },
  { rank: 2, handle: "@cairo_whale", staked: 19400, apy: "22%" },
  { rank: 3, handle: "@dubai_quant", staked: 12100, apy: "12%" },
  { rank: 4, handle: "@napa_alpha", staked: 8450, apy: "22%" },
  { rank: 5, handle: "@demo_user", staked: 150, apy: "12%" },
]

export function StakingView() {
  const state = useBankingStore()
  const { toast } = useToast()
  const [selectedPool, setSelectedPool] = useState<"flexible" | "lock90" | "lock365">("lock90")
  const [amount, setAmount] = useState("100")
  const [showConfetti, setShowConfetti] = useState(false)

  const parsed = Number.parseFloat(amount) || 0
  const apy = selectedPool === "flexible" ? 6 : selectedPool === "lock90" ? 12 : 22
  const estAnnual = (parsed * apy) / 100

  const handleStake = () => {
    try {
      const stk = bankingStore.createStake(selectedPool, parsed)
      setShowConfetti(true)
      toast({ title: "Pi Staked!", description: `${stk.amountPi} π earning ${stk.apyPct}% APY in ${stk.poolName}.` })
    } catch (err: any) {
      toast({ title: "Stake Failed", description: err.message, variant: "destructive" })
    }
  }

  return (
    <TeosPageShell>
      <ConfettiCelebration active={showConfetti} onComplete={() => setShowConfetti(false)} />

      <div className="space-y-6">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              <Layers className="w-6 h-6 text-[#593B8B]" />
              TEOS Pi Staking — Earn up to 22% APY
            </h1>
            <Badge className="bg-emerald-600 text-white">Auto-Compounding</Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Put idle Pi to work in institutional liquidity pools backed by Foreign RWA &amp; Remittance corridors.
          </p>
        </div>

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
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">{pool.name}</CardTitle>
                  <Badge variant={selectedPool === pool.id ? "default" : "secondary"}>{pool.badge}</Badge>
                </div>
                <CardDescription className="text-xs">{pool.lock}</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold text-emerald-600 dark:text-emerald-400">{pool.apy}% APY</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Calculator + Stake Action */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Card className="lg:col-span-7 border-[#593B8B]/25">
            <CardHeader>
              <CardTitle className="text-base">Stake Pi Calculator</CardTitle>
              <CardDescription>Selected Tier: {POOLS.find((p) => p.id === selectedPool)?.name} ({apy}% APY)</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                <div>
                  <Label className="text-xs">Amount to Stake (Pi)</Label>
                  <Input type="number" min="1" step="1" value={amount} onChange={(e) => setAmount(e.target.value)} className="h-12 text-lg font-bold" />
                </div>
                <div className="rounded-xl border bg-emerald-500/10 border-emerald-500/30 p-3">
                  <p className="text-xs text-muted-foreground">Estimated Annual Yield</p>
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
                Top 5 Pi Stakers
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              {TOP_STAKERS.map((st) => (
                <div key={st.rank} className="flex items-center justify-between rounded-lg border p-2.5">
                  <span className="font-mono font-semibold">#{st.rank} {st.handle}</span>
                  <span className="font-bold">{st.staked.toLocaleString()} π ({st.apy})</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* My Active Stakes */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">My Staking Positions ({state.v3.stakingPositions.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {state.v3.stakingPositions.map((stk) => (
              <div key={stk.id} className="rounded-lg border p-3.5 text-xs flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-sm">{stk.poolName} · {stk.amountPi} π ({stk.apyPct}% APY)</p>
                  <p className="text-muted-foreground">
                    Estimated Annual Yield: +{stk.estimatedAnnualPi} π · Unlock: {stk.unlockAt.slice(0, 10)}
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
                      onClick={() => {
                        bankingStore.unstakePosition(stk.id)
                        toast({ title: "Unstaked + Yield Claimed", description: `${stk.amountPi} π + 0.25 π bonus returned.` })
                      }}
                    >
                      <Unlock className="w-3.5 h-3.5 mr-1" />
                      Unstake
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </TeosPageShell>
  )
}
