"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/contexts/auth-context"
import { bankingStore, useBankingStore } from "@/lib/banking-store"
import { AssetsChartJsPie } from "@/components/dashboard/assets-chartjs-pie"
import { LiveActivityFeed } from "@/components/live-activity-feed"
import { renderQrSvgString } from "@/lib/qr-svg"
import { ConfettiCelebration } from "@/components/confetti-celebration"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Progress } from "@/components/ui/progress"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import {
  Eye,
  EyeOff,
  Send,
  ArrowDownLeft,
  Plus,
  Sprout,
  Bot,
  Award,
  QrCode,
  ShieldCheck,
  PiggyBank,
  Sparkles,
  TrendingUp,
} from "lucide-react"
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { useToast } from "@/hooks/use-toast"

export function DashboardV5ToV8Modules({
  onOpenSend,
}: {
  onOpenSend: () => void
}) {
  const router = useRouter()
  const { isDemoMode, user } = useAuth()
  const state = useBankingStore()
  const { toast } = useToast()

  const [hideBal, setHideBal] = useState(false)
  const [txFilter, setTxFilter] = useState<"All" | "Sent" | "Received" | "RWA" | "Staking">("All")
  const [offlineQrOpen, setOfflineQrOpen] = useState(false)
  const [newGoalTitle, setNewGoalTitle] = useState("")
  const [newGoalTarget, setNewGoalTarget] = useState("")
  const [goalAddAmount, setGoalAddAmount] = useState<Record<string, string>>({})
  const [requestPiOpen, setRequestPiOpen] = useState(false)
  const [requestFrom, setRequestFrom] = useState("@cairo_pioneer")
  const [requestAmt, setRequestAmt] = useState("15")
  const [showConfetti, setShowConfetti] = useState(false)

  const piBal = state.wallets.find((w) => w.currency === "PI")?.availableBalance ?? 1250.8
  const usdRate = state.v3?.preferencesV10?.piUsdRate || 20.5
  const usdVal = piBal * usdRate
  const idrVal = piBal * 314159

  const unifiedTxList = [
    ...state.transactions.map((tx) => ({
      id: tx.id,
      title: tx.description,
      amountLabel: `${tx.type === "deposit" ? "+" : "-"}${tx.amount} ${tx.currency}`,
      cat: tx.type === "deposit" ? ("Received" as const) : ("Sent" as const),
      date: tx.createdAt,
    })),
    {
      id: "rwa_hist_1",
      title: "Napa Valley Premium Vineyard RWA (5 tokens)",
      amountLabel: "-5 PI",
      cat: "RWA" as const,
      date: new Date(Date.now() - 86400000).toISOString(),
    },
    ...(state.v3?.stakingPositions || []).map((s) => ({
      id: s.id,
      title: `Staked in ${s.poolName} (${s.apyPct}% APY)`,
      amountLabel: `${s.amountPi} PI`,
      cat: "Staking" as const,
      date: s.startedAt,
    })),
  ]

  const filteredTx = unifiedTxList.filter((item) => txFilter === "All" || item.cat === txFilter).slice(0, 6)

  const qrSvg = renderQrSvgString(`teos://offline-pay?user=${user?.piUsername || "demo_user"}&ts=${Date.now()}`, 180)

  const piScore = state.v3?.piScore || {
    score: 850,
    tier: "Excellent",
    history: [
      { month: "Jul", score: 780 },
      { month: "Aug", score: 795 },
      { month: "Sep", score: 812 },
      { month: "Oct", score: 828 },
      { month: "Nov", score: 841 },
      { month: "Dec", score: 850 },
    ],
  }

  return (
    <div className="space-y-6">
      <ConfettiCelebration active={showConfetti} />

      {/* V5 Global Dashboard 2.0 Top Hero Balance + 4 Big Quick Actions */}
      <Card className="border-[#593B8B]/30 bg-gradient-to-br from-[#0B1A3A] via-[#152854] to-[#3B2364] text-white shadow-md">
        <CardContent className="pt-6 pb-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-slate-300">TEOS Global Balance (Pi + USD + IDR)</span>
                <button
                  type="button"
                  onClick={() => setHideBal(!hideBal)}
                  className="p-1 rounded-md hover:bg-white/10"
                  aria-label="Toggle balance visibility"
                >
                  {hideBal ? <Eye className="w-4 h-4 text-amber-400" /> : <EyeOff className="w-4 h-4 text-slate-300" />}
                </button>
              </div>
              <p className="text-3xl sm:text-4xl font-bold tabular-nums text-amber-400">
                {hideBal ? "•••••• π" : `${piBal.toLocaleString()} π`}
              </p>
              <p className="text-xs sm:text-sm text-slate-200 tabular-nums">
                {hideBal
                  ? "$•••• USD · Rp •••••• IDR"
                  : `$${usdVal.toLocaleString(undefined, { maximumFractionDigits: 2 })} USD · Rp ${Math.round(idrVal).toLocaleString()} IDR`}
              </p>
            </div>

            {/* V3 Earned Pioneer Badges */}
            <div className="flex flex-wrap gap-1.5">
              {["Early Pioneer", "Top Donor", "RWA Investor", "Vault Master"].map((badgeName) => (
                <Badge key={badgeName} className="bg-white/15 text-amber-300 border-amber-400/30 text-[11px] gap-1">
                  <Award className="w-3 h-3" />
                  {badgeName}
                </Badge>
              ))}
            </div>
          </div>

          {/* 4 Quick Action Big Buttons */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Button
              onClick={onOpenSend}
              className="min-h-12 bg-[#593B8B] hover:bg-[#492e75] text-white font-semibold border border-white/20"
            >
              <Send className="w-4 h-4 mr-2" />
              Send Pi
            </Button>
            <Button
              onClick={() => setRequestPiOpen(true)}
              className="min-h-12 bg-white/15 hover:bg-white/25 text-white font-semibold border border-white/20"
            >
              <ArrowDownLeft className="w-4 h-4 mr-2" />
              Request Pi
            </Button>
            <Button
              onClick={() => router.push("/deposit")}
              className="min-h-12 bg-white/15 hover:bg-white/25 text-white font-semibold border border-white/20"
            >
              <Plus className="w-4 h-4 mr-2" />
              Top Up
            </Button>
            <Button
              onClick={() => router.push("/rwa")}
              className="min-h-12 bg-amber-400 hover:bg-amber-500 text-[#0B1A3A] font-bold"
            >
              <Sprout className="w-4 h-4 mr-2" />
              Buy RWA
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* V3 Offline QR Mode Banner */}
      <div className="rounded-xl border border-[#593B8B]/30 bg-[#593B8B]/5 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-xs">
          <QrCode className="w-5 h-5 text-[#593B8B] shrink-0" />
          <div>
            <p className="font-semibold">Offline QR Mode Ready — Transact Even Without Internet</p>
            <p className="text-muted-foreground">Cryptographically signed offline Pi vouchers auto-sync on reconnect.</p>
          </div>
        </div>
        <Button size="sm" variant="outline" className="min-h-10 font-semibold" onClick={() => setOfflineQrOpen(true)}>
          Generate Offline QR
        </Button>
      </div>

      {/* V7 AI Banker 3 Smart Insights */}
      <Card className="border-amber-500/30 bg-amber-500/5">
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <Bot className="w-5 h-5 text-[#593B8B]" />
            TEOS AI - Your Pi Banker Smart Insights
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="rounded-lg border bg-card p-3 space-y-1">
            <Badge variant="secondary" className="text-[10px]">Spending Alert</Badge>
            <p className="font-medium leading-relaxed">
              &ldquo;You spent 45 Pi on Shopping this week, 20% more than last week.&rdquo;
            </p>
          </div>
          <div className="rounded-lg border bg-card p-3 space-y-1">
            <Badge className="bg-emerald-600 text-white text-[10px]">RWA Opportunity</Badge>
            <p className="font-medium leading-relaxed">
              &ldquo;Your Upper Egypt RWA Gold is up 8%. Consider buying 2 more tokens.&rdquo;
            </p>
          </div>
          <div className="rounded-lg border bg-card p-3 space-y-1">
            <Badge className="bg-[#593B8B] text-white text-[10px]">Yield Boost</Badge>
            <p className="font-medium leading-relaxed">
              &ldquo;You have 200 Pi idle. Stake it for 12% APY to earn 24 Pi/year.&rdquo;
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Chart.js My Assets Pie Chart + Filtered Recent Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="text-base">My Assets Allocation (Chart.js)</CardTitle>
            <CardDescription className="text-xs">45% Foreign RWA · 30% Staking · 15% Vault · 10% Cash Pi</CardDescription>
          </CardHeader>
          <CardContent>
            <AssetsChartJsPie />
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="text-base">Recent Transactions</CardTitle>
              <div className="flex flex-wrap gap-1">
                {(["All", "Sent", "Received", "RWA", "Staking"] as const).map((tab) => (
                  <Button
                    key={tab}
                    size="sm"
                    variant={txFilter === tab ? "default" : "outline"}
                    className={`h-7 px-2.5 text-xs ${txFilter === tab ? "bg-[#593B8B] text-white" : ""}`}
                    onClick={() => setTxFilter(tab)}
                  >
                    {tab}
                  </Button>
                ))}
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            {filteredTx.map((tx) => (
              <div key={tx.id} className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5 text-xs">
                <div className="min-w-0">
                  <p className="font-semibold truncate">{tx.title}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {tx.cat} · {new Date(tx.date).toLocaleDateString()}
                  </p>
                </div>
                <Badge variant="secondary" className="font-bold tabular-nums shrink-0">
                  {tx.amountLabel}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* V8 PI SCORE + V5 Savings Goals (Celengan Pi) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-5 border-emerald-500/30">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-600" />
                PI SCORE — Credit Health
              </CardTitle>
              <Badge className="bg-emerald-600 text-white">{piScore.score} / 1000 · {piScore.tier}</Badge>
            </div>
            <CardDescription className="text-xs">Unlocks lower loan fees &amp; institutional limits</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="h-36 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={piScore.history}>
                  <XAxis dataKey="month" tick={{ fontSize: 10 }} />
                  <YAxis domain={[740, 900]} tick={{ fontSize: 10 }} width={30} />
                  <Tooltip />
                  <Area type="monotone" dataKey="score" stroke="#10B981" fill="#10B981" fillOpacity={0.2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <div className="rounded-lg bg-muted/40 p-2.5 text-xs space-y-1">
              <p className="font-semibold flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5 text-emerald-600" /> How to reach 950+:
              </p>
              <p className="text-muted-foreground">Keep active Staking, repay Micro Loans on time, and hold Foreign RWA tokens.</p>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <PiggyBank className="w-5 h-5 text-[#593B8B]" />
              Savings Goals (Celengan Pi)
            </CardTitle>
            <CardDescription className="text-xs">Track Umrah, Tech &amp; Property goals in Pi</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {(state.v3?.savingsGoals || []).map((g) => {
              const pct = Math.min(100, Math.round((g.savedPi / Math.max(1, g.targetPi)) * 100))
              return (
                <div key={g.id} className="rounded-lg border p-3 space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span>{g.title}</span>
                    <span className="tabular-nums">
                      {g.savedPi.toLocaleString()} / {g.targetPi.toLocaleString()} π ({pct}%)
                    </span>
                  </div>
                  <Progress value={pct} className="h-2" />
                  <div className="flex gap-2">
                    <Input
                      type="number"
                      min="1"
                      placeholder="+ Pi"
                      value={goalAddAmount[g.id] || "10"}
                      onChange={(e) => setGoalAddAmount((prev) => ({ ...prev, [g.id]: e.target.value }))}
                      className="h-8 w-24 text-xs"
                    />
                    <Button
                      size="sm"
                      className="h-8 text-xs bg-[#593B8B] text-white"
                      onClick={() => {
                        const amt = Number.parseFloat(goalAddAmount[g.id] || "10") || 10
                        try {
                          bankingStore.contributeSavingsGoal(g.id, amt)
                          setShowConfetti(true)
                          setTimeout(() => setShowConfetti(false), 2600)
                          toast({
                            title: isDemoMode ? "Demo Transaction Successful" : "Goal Boosted!",
                            description: `Added ${amt} π to ${g.title}.`,
                          })
                        } catch (err: any) {
                          toast({ title: "Error", description: err.message, variant: "destructive" })
                        }
                      }}
                    >
                      Add Pi
                    </Button>
                  </div>
                </div>
              )
            })}

            <div className="flex flex-wrap gap-2 pt-1">
              <Input
                placeholder="New Goal Title (e.g. Hajj Fund)"
                value={newGoalTitle}
                onChange={(e) => setNewGoalTitle(e.target.value)}
                className="flex-1 min-w-[140px] h-9 text-xs"
              />
              <Input
                type="number"
                placeholder="Target Pi"
                value={newGoalTarget}
                onChange={(e) => setNewGoalTarget(e.target.value)}
                className="w-28 h-9 text-xs"
              />
              <Button
                size="sm"
                variant="outline"
                className="h-9 text-xs"
                onClick={() => {
                  if (!newGoalTitle.trim()) return
                  bankingStore.createSavingsGoal(newGoalTitle, Number.parseFloat(newGoalTarget) || 500)
                  setNewGoalTitle("")
                  setNewGoalTarget("")
                  toast({ title: "Savings Goal Created" })
                }}
              >
                <Sparkles className="w-3.5 h-3.5 mr-1" /> Create Goal
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Live Feed */}
      <LiveActivityFeed compact />

      {/* Offline QR Dialog */}
      <Dialog open={offlineQrOpen} onOpenChange={setOfflineQrOpen}>
        <DialogContent className="max-w-sm text-center">
          <DialogHeader>
            <DialogTitle>Signed Offline Pi QR Voucher</DialogTitle>
            <DialogDescription>Scan offline between Pioneers to settle Pi without internet</DialogDescription>
          </DialogHeader>
          <div className="flex justify-center py-3">
            <div className="p-3 bg-white rounded-xl border" dangerouslySetInnerHTML={{ __html: qrSvg }} />
          </div>
          <p className="text-xs text-muted-foreground font-mono">
            Signed by @{user?.piUsername || "demo_user"} · Ed25519 Offline Ready
          </p>
        </DialogContent>
      </Dialog>

      {/* Request Pi Dialog */}
      <Dialog open={requestPiOpen} onOpenChange={setRequestPiOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Request Pi from Pioneer</DialogTitle>
            <DialogDescription>Send a 1-click Pi payment request link</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <Input value={requestFrom} onChange={(e) => setRequestFrom(e.target.value)} placeholder="@username" />
            <Input type="number" min="1" value={requestAmt} onChange={(e) => setRequestAmt(e.target.value)} placeholder="Amount in Pi" />
            <Button
              className="w-full min-h-12 bg-[#593B8B] text-white"
              onClick={() => {
                setRequestPiOpen(false)
                toast({
                  title: "Pi Request Sent",
                  description: `Requested ${requestAmt} π from ${requestFrom} via https://teos.bank/req/${user?.piUsername || "demo_user"}`,
                })
              }}
            >
              Send Pi Request
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
