"use client"

import { useState } from "react"
import { TeosPageShell } from "@/components/teos-page-shell"
import { bankingStore, useBankingStore } from "@/lib/banking-store"
import { FinancialDisclaimer } from "@/components/financial-disclaimer"
import { ConfettiCelebration } from "@/components/confetti-celebration"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { HandCoins, ShieldCheck, CheckCircle2 } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

const LOAN_TIERS = [
  { id: "micro", name: "Micro Loan", maxPi: 50, feePct: 2, termDays: 30, desc: "Instant starter liquidity · Pay in 30 days" },
  { id: "rwa", name: "RWA Collateral Loan", maxPi: 500, feePct: 3.5, termDays: 90, desc: "Backed by your Foreign RWA tokens" },
  { id: "business", name: "Business Loan", maxPi: 5000, feePct: 4.5, termDays: 180, desc: "KYC Verified Merchants & UMKM expansion" },
] as const

export function LoansView() {
  const state = useBankingStore()
  const { toast } = useToast()
  const [selectedTierId, setSelectedTierId] = useState<"micro" | "rwa" | "business">("micro")
  const [amount, setAmount] = useState(30)
  const [showConfetti, setShowConfetti] = useState(false)

  const tier = LOAN_TIERS.find((t) => t.id === selectedTierId) || LOAN_TIERS[0]
  const clampedAmount = Math.min(tier.maxPi, Math.max(5, amount))
  const totalRepay = Number((clampedAmount * (1 + tier.feePct / 100)).toFixed(2))

  const handleApply = () => {
    try {
      const loan = bankingStore.takeLoanV5(tier.name, clampedAmount, tier.feePct, tier.termDays)
      setShowConfetti(true)
      toast({
        title: "Loan Instant Approved & Disbursed!",
        description: `+${loan.amountPi} π credited to your Pi Wallet.`,
      })
    } catch (err: any) {
      toast({ title: "Loan Failed", description: err.message, variant: "destructive" })
    }
  }

  return (
    <TeosPageShell>
      <ConfettiCelebration active={showConfetti} onComplete={() => setShowConfetti(false)} />

      <div className="space-y-6">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              <HandCoins className="w-6 h-6 text-[#593B8B]" />
              TEOS Loans — Pinjam Pi Credit
            </h1>
            <Badge className="bg-emerald-600 text-white">AI Instant Underwriting</Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            PI SCORE Verified ({state.v3.piScore.score}/1000 {state.v3.piScore.tier}) · Zero Hidden Charges
          </p>
        </div>

        {/* 3 Loan Products */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {LOAN_TIERS.map((t) => (
            <Card
              key={t.id}
              onClick={() => {
                setSelectedTierId(t.id)
                setAmount(Math.min(t.maxPi, Math.max(10, Math.round(t.maxPi * 0.4))))
              }}
              className={`cursor-pointer transition-all ${
                selectedTierId === t.id ? "border-2 border-[#593B8B] shadow-md" : "hover:border-[#593B8B]/40"
              }`}
            >
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">{t.name}</CardTitle>
                  <Badge variant="outline">{t.feePct}% fee</Badge>
                </div>
                <CardDescription className="text-xs">{t.desc}</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-[#593B8B] dark:text-[#c4a7f7]">Up to {t.maxPi.toLocaleString()} π</p>
                <p className="text-xs text-muted-foreground mt-1">Term: {t.termDays} days</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Calculator */}
        <Card className="border-[#593B8B]/25">
          <CardHeader>
            <CardTitle className="text-base">Loan Repayment Calculator — {tier.name}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span>Borrow Amount</span>
                <span className="text-lg font-bold text-[#593B8B]">{clampedAmount} π</span>
              </div>
              <Slider value={[clampedAmount]} min={5} max={tier.maxPi} step={5} onValueChange={([v]) => setAmount(v)} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="rounded-lg border p-3">
                <p className="text-muted-foreground">Disbursed Instantly</p>
                <p className="text-lg font-bold">{clampedAmount} π</p>
              </div>
              <div className="rounded-lg border p-3">
                <p className="text-muted-foreground">Transparent Fee ({tier.feePct}%)</p>
                <p className="text-lg font-bold">{(totalRepay - clampedAmount).toFixed(2)} π</p>
              </div>
              <div className="rounded-lg border bg-emerald-500/10 border-emerald-500/30 p-3">
                <p className="text-muted-foreground">Total Due ({tier.termDays}d)</p>
                <p className="text-lg font-bold text-emerald-700 dark:text-emerald-300">{totalRepay} π</p>
              </div>
            </div>

            <Button className="w-full min-h-12 bg-[#593B8B] hover:bg-[#492e75] text-white font-semibold" onClick={handleApply}>
              <ShieldCheck className="w-4 h-4 mr-2" />
              Apply &amp; Instant Approve ({clampedAmount} π)
            </Button>
          </CardContent>
        </Card>

        {/* My Active Loans */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">My Active Pi Loans ({state.v3.activeLoans.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {state.v3.activeLoans.map((ln) => {
              const remaining = Math.max(0, Number((ln.totalDuePi - ln.paidPi).toFixed(2)))
              return (
                <div key={ln.id} className="rounded-lg border p-3.5 text-xs flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-sm">{ln.tierName} · {ln.amountPi} π</p>
                    <p className="text-muted-foreground">
                      Paid: {ln.paidPi} π / {ln.totalDuePi} π · Remaining: {remaining} π
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge className={ln.status === "Repaid" ? "bg-emerald-600 text-white" : "bg-amber-500 text-white"}>
                      {ln.status}
                    </Badge>
                    {ln.status === "Active" && remaining > 0 && (
                      <Button
                        size="sm"
                        onClick={() => {
                          try {
                            bankingStore.repayLoanV5(ln.id, remaining)
                            toast({ title: "Loan Repaid in Full!", description: `Settled ${remaining} π.` })
                          } catch (err: any) {
                            toast({ title: "Repayment Failed", description: err.message, variant: "destructive" })
                          }
                        }}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                        Pay Now ({remaining} π)
                      </Button>
                    )}
                  </div>
                </div>
              )
            })}
          </CardContent>
        </Card>

        <FinancialDisclaimer />
      </div>
    </TeosPageShell>
  )
}
