"use client"

import { useState } from "react"
import { TeosPageShell } from "@/components/teos-page-shell"
import { bankingStore, useBankingStore } from "@/lib/banking-store"
import { FinancialDisclaimer } from "@/components/financial-disclaimer"
import { ConfettiCelebration } from "@/components/confetti-celebration"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import { Coins, Sparkles, Vote, Award, Percent, TrendingUp } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

export function IpoView() {
  const state = useBankingStore()
  const { toast } = useToast()
  const ipo = state.v3.ipoState

  const [buyPi, setBuyPi] = useState("10")
  const [stakeCoins, setStakeCoins] = useState("100")
  const [showConfetti, setShowConfetti] = useState(false)

  const progressPct = Math.round((ipo.soldSupply / ipo.totalSupply) * 100)
  const parsedPi = Number.parseFloat(buyPi) || 0
  const teosReceived = parsedPi * ipo.teosPricePerPi

  return (
    <TeosPageShell>
      <ConfettiCelebration active={showConfetti} onComplete={() => setShowConfetti(false)} />

      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
                <Coins className="w-6 h-6 text-amber-500" />
                TEOS Global IPO — Own a Piece of TEOS BankChain
              </h1>
              <Badge className="bg-amber-500 text-slate-950 font-bold">1 π = {ipo.teosPricePerPi} TEOS Coins</Badge>
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              Total Supply: {ipo.totalSupply.toLocaleString()} TEOS · Share bank profits, vote in DAO governance, and slash fees by 50%.
            </p>
          </div>
        </div>

        {/* Sale Progress */}
        <Card className="border-[#593B8B]/30">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Global Token Sale Progress</CardTitle>
              <Badge className="bg-emerald-600 text-white">{progressPct}% Sold</Badge>
            </div>
            <CardDescription className="text-xs">
              {ipo.soldSupply.toLocaleString()} / {ipo.totalSupply.toLocaleString()} TEOS Coins allocated
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Progress value={progressPct} className="h-3" />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              {[
                { icon: TrendingUp, title: "Share of Bank Profit", desc: "Quarterly dividend pool in Pi" },
                { icon: Vote, title: "Vote on New Features", desc: "DAO Governance voting power" },
                { icon: Percent, title: "Lower Fees 50%", desc: "Instant fee rebates across TEOS" },
                { icon: Award, title: "Exclusive TEOS IPO NFT", desc: "Genesis stakeholder badge" },
              ].map((b) => {
                const Icon = b.icon
                return (
                  <div key={b.title} className="rounded-lg border p-3 space-y-1">
                    <p className="font-bold flex items-center gap-1.5 text-sm">
                      <Icon className="w-4 h-4 text-[#593B8B]" /> {b.title}
                    </p>
                    <p className="text-muted-foreground">{b.desc}</p>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>

        {/* Buy & Stake */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Card className="lg:col-span-6 border-[#593B8B]/25">
            <CardHeader>
              <CardTitle className="text-base">Buy TEOS Coins with Pi</CardTitle>
              <CardDescription>Rate: 1 π = {ipo.teosPricePerPi} TEOS Coins</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label className="text-xs">Amount to Invest (Pi)</Label>
                <Input type="number" min="1" step="1" value={buyPi} onChange={(e) => setBuyPi(e.target.value)} className="h-12 text-lg font-bold" />
              </div>
              <div className="rounded-lg border bg-emerald-500/10 border-emerald-500/30 p-3.5 text-xs flex items-center justify-between">
                <span>You Receive Instantly</span>
                <strong className="text-lg text-emerald-700 dark:text-emerald-300">{teosReceived.toLocaleString()} TEOS</strong>
              </div>
              <Button
                className="w-full min-h-12 bg-[#593B8B] hover:bg-[#492e75] text-white font-semibold"
                onClick={() => {
                  try {
                    const coins = bankingStore.buyIpoTeosCoins(parsedPi)
                    setShowConfetti(true)
                    toast({ title: "TEOS Coins Purchased!", description: `+${coins.toLocaleString()} TEOS added to your wallet.` })
                  } catch (err: any) {
                    toast({ title: "Purchase Failed", description: err.message, variant: "destructive" })
                  }
                }}
              >
                <Sparkles className="w-4 h-4 mr-1.5" /> Buy TEOS Coin with Pi
              </Button>
            </CardContent>
          </Card>

          <Card className="lg:col-span-6">
            <CardHeader>
              <CardTitle className="text-base">My TEOS Coins &amp; 20% APY Staking</CardTitle>
              <CardDescription>Stake TEOS equity tokens to earn 20% APY rewards</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg border p-3">
                  <p className="text-muted-foreground">Available TEOS Coins</p>
                  <p className="text-2xl font-bold text-[#593B8B] dark:text-[#c4a7f7]">{ipo.userTeosCoins.toLocaleString()}</p>
                  <p className="text-muted-foreground mt-1">Value: {(ipo.userTeosCoins / ipo.teosPricePerPi).toFixed(1)} π</p>
                </div>
                <div className="rounded-lg border p-3 bg-amber-500/10 border-amber-500/30">
                  <p className="text-muted-foreground">Staked @ 20% APY</p>
                  <p className="text-2xl font-bold text-amber-600 dark:text-amber-400">{ipo.stakedTeosCoins.toLocaleString()}</p>
                  <p className="text-muted-foreground mt-1">Earning +{(ipo.stakedTeosCoins * 0.2).toFixed(0)} TEOS/yr</p>
                </div>
              </div>
              <div className="flex gap-2">
                <Input type="number" min="10" value={stakeCoins} onChange={(e) => setStakeCoins(e.target.value)} />
                <Button
                  className="bg-emerald-600 hover:bg-emerald-700 text-white shrink-0"
                  onClick={() => {
                    try {
                      const amt = Number.parseInt(stakeCoins, 10) || 50
                      bankingStore.stakeTeosCoins(amt)
                      setShowConfetti(true)
                      toast({ title: "TEOS Coins Staked!", description: `${amt} TEOS earning 20% APY.` })
                    } catch (err: any) {
                      toast({ title: "Stake Failed", description: err.message, variant: "destructive" })
                    }
                  }}
                >
                  Stake TEOS Coin (20% APY)
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        <FinancialDisclaimer />
      </div>
    </TeosPageShell>
  )
}
