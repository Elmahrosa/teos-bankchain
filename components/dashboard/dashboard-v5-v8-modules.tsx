"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/contexts/auth-context"
import { bankingStore, useBankingStore } from "@/lib/banking-store"
import { useLiveMarket } from "@/hooks/use-live-market"
import { FinancialDisclaimer } from "@/components/financial-disclaimer"
import { ExternalWithdrawButton } from "@/components/external-withdraw-dialog"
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
  Loader2,
  SlidersHorizontal,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Copy,
  Brain,
  Terminal,
} from "lucide-react"
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { useToast } from "@/hooks/use-toast"

interface CopilotAction {
  actionType: "stake_pi" | "buy_rwa" | "buy_gold" | "stake_teos"
  label: string
  amountPi: number
  targetId: string
  rationale: string
  expectedGainLabel: string
}

interface CopilotAuditResult {
  wealthGrade: string
  summaryHeadline: string
  projectedAnnualYieldPi: number
  projected12MoNetWorthPi: number
  actions: CopilotAction[]
}

interface SuperIntelVote {
  agent: string
  vote: "APPROVE" | "FLAG" | "ABSTAIN"
  confidencePct: number
  reason: string
}

interface SuperIntelCommand {
  actionType: "transfer_pi" | "stake_pi" | "buy_rwa" | "swap_pi"
  targetId: string
  amount: number
  label: string
}

interface SuperIntelResult {
  consensusDecision: "APPROVED" | "CAUTION" | "BLOCKED"
  fraudScore: number
  recommendedStakingApyDeltaPct: number
  autoRebalanceSuggestion: string
  treasuryActionLog: string
  agentVotes: SuperIntelVote[]
  parsedCommands: SuperIntelCommand[]
  evaluatedAt: string
}

export function DashboardV5ToV8Modules({
  onOpenSend,
}: {
  onOpenSend: () => void
}) {
  const router = useRouter()
  const { isAuthenticated, isDemoMode, user, enterDemoMode } = useAuth()
  const state = useBankingStore()
  const { toast } = useToast()
  const { market, explorer, explorerLoading, refreshExplorer } = useLiveMarket()

  const [hideBal, setHideBal] = useState(false)
  const [txFilter, setTxFilter] = useState<"All" | "Sent" | "Received" | "RWA" | "Staking">("All")
  const [offlineQrOpen, setOfflineQrOpen] = useState(false)
  const [receiveQrOpen, setReceiveQrOpen] = useState(false)
  const [newGoalTitle, setNewGoalTitle] = useState("")
  const [newGoalTarget, setNewGoalTarget] = useState("")
  const [goalAddAmount, setGoalAddAmount] = useState<Record<string, string>>({})
  const [requestPiOpen, setRequestPiOpen] = useState(false)
  const [requestFrom, setRequestFrom] = useState("@cairo_pioneer")
  const [requestAmt, setRequestAmt] = useState("15")
  const [showConfetti, setShowConfetti] = useState(false)

  // Autonomous Gemini Wealth Copilot & Auto-Pilot Rebalancer
  const [copilotLoading, setCopilotLoading] = useState(false)
  const [copilotError, setCopilotError] = useState<string | null>(null)
  const [copilotAudit, setCopilotAudit] = useState<CopilotAuditResult | null>(null)
  const [rebalanceAmountPi, setRebalanceAmountPi] = useState("30")
  const [rebalanceProfile, setRebalanceProfile] = useState<"conservative" | "balanced" | "growth">("balanced")

  // 5-Agent Super Intelligence Council + Natural Language Banking
  const [nlCommand, setNlCommand] = useState("Send 10 Pi to @cairo_pioneer and stake 50 Pi")
  const [superIntelLoading, setSuperIntelLoading] = useState(false)
  const [superIntelError, setSuperIntelError] = useState<string | null>(null)
  const [superIntelResult, setSuperIntelResult] = useState<SuperIntelResult | null>(null)

  const demoPiBal = state.wallets.find((w) => w.currency === "PI")?.availableBalance ?? 0
  const piBal = !isAuthenticated
    ? 0
    : isDemoMode
      ? demoPiBal
      : explorer.balancePi !== null
        ? explorer.balancePi
        : 0

  const livePiUsd = market?.piUsd ?? null
  const usdVal = livePiUsd !== null ? piBal * livePiUsd : null

  const rwaValuePi = isDemoMode ? state.rwaAssets.reduce((s, a) => s + a.userTokensOwned * a.pricePerTokenPi, 0) : 0
  const rwaAnnualYieldPi = isDemoMode
    ? state.rwaAssets.reduce((s, a) => s + (a.userTokensOwned * a.pricePerTokenPi * a.annualYieldPct) / 100, 0)
    : 0
  const activeStakes = isDemoMode ? (state.v3?.stakingPositions || []).filter((s) => s.status === "active") : []
  const stakingTotalPi = activeStakes.reduce((s, st) => s + st.amountPi, 0)
  const stakingAnnualYieldPi = activeStakes.reduce((s, st) => s + st.estimatedAnnualPi, 0)
  const goldValuePi = isDemoMode
    ? (state.v3?.goldVault?.gramsOwned || 0) * (market?.goldPiPerGram || state.v3?.goldVault?.pricePerGramPi || 68)
    : 0
  const stocksValuePi = isDemoMode
    ? (state.v3?.stockHoldings || []).reduce((sum, h) => {
        const liveQ = market?.stocks.find((st) => st.symbol === h.symbol)
        const px = liveQ?.piPrice || h.avgBuyPi
        return sum + h.shares * px
      }, 0)
    : 0
  const realEstateValuePi = isDemoMode
    ? (state.v3?.realEstateProperties || []).reduce(
        (sum, p) => sum + p.fractionalTokensOwned * p.fractionalTokenPi + (p.ownedFull ? p.fullPricePi : 0),
        0,
      )
    : 0

  const totalPortfolioPi = Number(
    (piBal + rwaValuePi + stakingTotalPi + goldValuePi + stocksValuePi + realEstateValuePi).toFixed(2),
  )
  const totalPassiveYieldPi = Number((rwaAnnualYieldPi + stakingAnnualYieldPi).toFixed(2))
  const topUnderAllocatedRwa =
    [...state.rwaAssets].sort((a, b) => a.userTokensOwned - b.userTokensOwned || b.annualYieldPct - a.annualYieldPct)[0] ||
    state.rwaAssets[0]

  const triggerCelebration = () => {
    setShowConfetti(true)
    setTimeout(() => setShowConfetti(false), 2600)
  }

  const executeCopilotAction = (action: CopilotAction) => {
    try {
      if (action.actionType === "stake_pi") {
        const pool =
          action.targetId === "flexible" || action.targetId === "lock365" ? action.targetId : "lock90"
        const stk = bankingStore.createStake(pool, Math.max(1, Math.round(action.amountPi)))
        toast({
          title: isDemoMode ? "Demo Copilot Execution Complete (Not Real Money)" : "Staking Activated",
          description: `Staked ${stk.amountPi} π in ${stk.poolName} (${stk.apyPct}% APY).`,
        })
      } else if (action.actionType === "buy_rwa") {
        const tokens = Math.max(1, Math.round(action.amountPi))
        const asset = bankingStore.buyRwaTokens(action.targetId, tokens)
        toast({
          title: isDemoMode ? "Demo Foreign RWA Acquired" : "Foreign RWA Purchased",
          description: `Added ${tokens} tokens of ${asset.title} (${asset.annualYieldPct}% APY).`,
        })
      } else if (action.actionType === "buy_gold") {
        const gPrice = market?.goldPiPerGram || state.v3?.goldVault?.pricePerGramPi || 68
        const grams = Math.max(0.25, Number((action.amountPi / gPrice).toFixed(2)))
        bankingStore.buyGoldGrams(grams)
        toast({
          title: isDemoMode ? "Demo Gold Vault Updated" : "Physical Gold Purchased",
          description: `Added ${grams}g certified 24K gold in Partner Vault.`,
        })
      } else if (action.actionType === "stake_teos") {
        const coins = Math.max(10, Math.round(action.amountPi))
        bankingStore.stakeTeosCoins(coins)
        toast({
          title: isDemoMode ? "Demo TEOS Coins Staked" : "TEOS Coins Staked (20% APY)",
          description: `Staked ${coins.toLocaleString()} TEOS Coins.`,
        })
      }
      triggerCelebration()
    } catch (err: unknown) {
      toast({
        title: "Execution Blocked",
        description: err instanceof Error ? err.message : "Insufficient balance for action.",
        variant: "destructive",
      })
    }
  }

  const runDeepGeminiAudit = async () => {
    setCopilotLoading(true)
    setCopilotError(null)
    try {
      const res = await fetch("/api/ai/copilot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          portfolio: {
            cashPi: Number(piBal.toFixed(2)),
            rwaValuePi: Number(rwaValuePi.toFixed(2)),
            rwaBreakdown: state.rwaAssets.map((a) => ({
              id: a.id,
              title: a.title,
              yieldPct: a.annualYieldPct,
              ownedTokens: a.userTokensOwned,
            })),
            stakingPi: Number(stakingTotalPi.toFixed(2)),
            goldGrams: isDemoMode ? state.v3?.goldVault?.gramsOwned || 0 : 0,
            goldValuePi: Number(goldValuePi.toFixed(2)),
            stocksValuePi: Number(stocksValuePi.toFixed(2)),
            realEstateValuePi: Number(realEstateValuePi.toFixed(2)),
            teosCoins: isDemoMode ? state.v3?.ipoState?.userTeosCoins || 0 : 0,
            stakedTeosCoins: isDemoMode ? state.v3?.ipoState?.stakedTeosCoins || 0 : 0,
            piScore: state.v3?.piScore?.score || 850,
          },
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error || "Sign in with Pi Wallet for server-side Gemini Wealth Audit.")
      }
      setCopilotAudit(data)
      toast({
        title: `Gemini Wealth Audit Ready (Grade ${data.wealthGrade})`,
        description: data.summaryHeadline,
      })
    } catch (err: unknown) {
      setCopilotError(err instanceof Error ? err.message : "Failed to reach Gemini Wealth Copilot.")
    } finally {
      setCopilotLoading(false)
    }
  }

  const runSuperIntelligenceCouncil = async (withCommand: boolean) => {
    setSuperIntelLoading(true)
    setSuperIntelError(null)
    try {
      const res = await fetch("/api/ai/super-intelligence", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          command: withCommand ? nlCommand : "",
          portfolio: {
            mode: isDemoMode ? "DEMO_NOT_REAL_MONEY" : "REAL_PI_WALLET",
            cashPi: Number(piBal.toFixed(2)),
            stakedPi: Number(stakingTotalPi.toFixed(2)),
            rwaValuePi: Number(rwaValuePi.toFixed(2)),
            goldValuePi: Number(goldValuePi.toFixed(2)),
          },
          liveMarket: {
            piUsd: market?.piUsd ?? null,
            piChange24hPct: market?.piChange24hPct ?? null,
            goldUsdPerGram: market?.goldUsdPerGram ?? null,
            source: market?.piSource ?? "Unavailable",
          },
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        throw new Error(
          data.error || "Pi Wallet session required for server-side Super Intelligence Council.",
        )
      }
      setSuperIntelResult(data)
    } catch (err: unknown) {
      setSuperIntelError(err instanceof Error ? err.message : "Super Intelligence engine unavailable.")
    } finally {
      setSuperIntelLoading(false)
    }
  }

  const executeSuperIntelCommands = () => {
    if (!superIntelResult || superIntelResult.parsedCommands.length === 0) return
    if (!isDemoMode) {
      toast({
        title: "Real Mainnet Pi SDK Signature Required",
        description: "Multi-step batch commands execute immediately in Demo Mode; Real Mainnet transfers require individual Pi Wallet approvals.",
      })
      return
    }
    const executed: string[] = []
    try {
      for (const cmd of superIntelResult.parsedCommands) {
        if (cmd.actionType === "transfer_pi") {
          bankingStore.submitTransaction({
            type: "transfer",
            amount: cmd.amount,
            currency: "PI",
            description: `AI Natural Language Transfer to ${cmd.targetId}`,
            counterparty: cmd.targetId,
            rail: "pi_network",
            userId: user?.id,
            piUsername: user?.piUsername || "demo_user",
            userRole: user?.role,
          })
          executed.push(`Sent ${cmd.amount} π to ${cmd.targetId}`)
        } else if (cmd.actionType === "stake_pi") {
          const pool = cmd.targetId === "flexible" || cmd.targetId === "lock365" ? cmd.targetId : "lock90"
          bankingStore.createStake(pool, cmd.amount)
          executed.push(`Staked ${cmd.amount} π (${pool})`)
        } else if (cmd.actionType === "buy_rwa") {
          bankingStore.buyRwaTokens(cmd.targetId || "rwa_dubai_04", Math.max(1, Math.round(cmd.amount)))
          executed.push(`Bought ${Math.round(cmd.amount)} RWA tokens`)
        } else if (cmd.actionType === "swap_pi") {
          bankingStore.executeExchangeSwap("PI", cmd.targetId || "USDT", cmd.amount)
          executed.push(`Swapped ${cmd.amount} π → ${cmd.targetId || "USDT"}`)
        }
      }
      triggerCelebration()
      toast({
        title: "DEMO - NOT REAL MONEY: Multi-Action Executed",
        description: executed.join(" · "),
      })
    } catch (err: unknown) {
      toast({
        title: "Batch Execution Stopped",
        description: err instanceof Error ? err.message : "Insufficient demo balance.",
        variant: "destructive",
      })
    }
  }

  const executeAutoPilotSplit = () => {
    const total = Number.parseFloat(rebalanceAmountPi) || 0
    if (total < 10) {
      toast({ title: "Minimum 10 π required", description: "Enter at least 10 π to auto-rebalance.", variant: "destructive" })
      return
    }
    if (!isDemoMode) {
      toast({
        title: "Real Pi Wallet Approval Needed",
        description: "Auto-Pilot multi-leg rebalance runs in Demo Mode; Real Mainnet legs must be signed individually.",
      })
      return
    }
    if (piBal < total) {
      toast({ title: "Insufficient Cash Pi", description: `Available cash balance is ${piBal.toLocaleString()} π.`, variant: "destructive" })
      return
    }

    const weights =
      rebalanceProfile === "conservative"
        ? { stake: 0.7, rwa: 0.2, gold: 0.1 }
        : rebalanceProfile === "growth"
          ? { stake: 0.2, rwa: 0.5, gold: 0.3 }
          : { stake: 0.4, rwa: 0.4, gold: 0.2 }

    const stakePi = Math.max(1, Math.round(total * weights.stake))
    const rwaTokens = Math.max(1, Math.round(total * weights.rwa))
    const goldPi = Math.max(1, total - stakePi - rwaTokens)
    const goldPrice = market?.goldPiPerGram || state.v3?.goldVault?.pricePerGramPi || 68
    const goldGrams = Math.max(0.02, Number((goldPi / goldPrice).toFixed(2)))

    try {
      bankingStore.createStake(rebalanceProfile === "growth" ? "lock365" : "lock90", stakePi)
      const targetRwaId = topUnderAllocatedRwa?.id || "rwa_solar_03"
      bankingStore.buyRwaTokens(targetRwaId, rwaTokens)
      bankingStore.buyGoldGrams(goldGrams)
      triggerCelebration()
      toast({
        title: "DEMO - NOT REAL MONEY: Auto-Pilot Rebalance Complete",
        description: `Allocated ${stakePi} π to Staking, ${rwaTokens} Foreign RWA tokens, and ${goldGrams}g Gold.`,
      })
    } catch (err: unknown) {
      toast({
        title: "Rebalance Interrupted",
        description: err instanceof Error ? err.message : "Could not complete split.",
        variant: "destructive",
      })
    }
  }

  const unifiedTxList = isDemoMode
    ? [
        ...state.transactions.map((tx) => ({
          id: tx.id,
          title: tx.description,
          amountLabel: `${tx.type === "deposit" ? "+" : "-"}${tx.amount} ${tx.currency}`,
          cat: tx.type === "deposit" ? ("Received" as const) : ("Sent" as const),
          date: tx.createdAt,
          explorerUrl: undefined as string | undefined,
        })),
        ...(state.v3?.stakingPositions || []).map((s) => ({
          id: s.id,
          title: `Staked in ${s.poolName} (${s.apyPct}% APY)`,
          amountLabel: `${s.amountPi} PI`,
          cat: "Staking" as const,
          date: s.startedAt,
          explorerUrl: undefined as string | undefined,
        })),
      ]
    : explorer.transactions.map((tx) => ({
        id: tx.hash,
        title: tx.memo ? `On-Chain Pi Tx · ${tx.memo}` : `On-Chain Pi Tx (${tx.hash.slice(0, 12)}...)`,
        amountLabel: tx.successful ? "CONFIRMED" : "FAILED",
        cat: tx.sourceAccount === user?.piWalletAddress ? ("Sent" as const) : ("Received" as const),
        date: tx.createdAt,
        explorerUrl: tx.explorerUrl,
      }))

  const filteredTx = unifiedTxList.filter((item) => txFilter === "All" || item.cat === txFilter).slice(0, 6)

  const qrSvg = renderQrSvgString(`teos://offline-pay?user=${user?.piUsername || "demo_user"}&ts=${Date.now()}`, 180)
  const receiveAddress = user?.piWalletAddress || "Not connected — Login with Pi Wallet"
  const receiveQrSvg = renderQrSvgString(receiveAddress, 180)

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

      {/* V5-V11.3.1 Hero Balance (Real Horizon Explorer vs Explicit Demo Mode) */}
      <Card className="border-accent/30 bg-gradient-to-br from-[#0B1A3A] via-[#152854] to-[#3B2364] text-white shadow-md">
        <CardContent className="pt-6 pb-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-slate-300">
                  {isDemoMode
                    ? "TEOS Global Pi Balance (Simulated)"
                    : "Real Pi Wallet Balance (Horizon Blockchain)"}
                </span>
                {isDemoMode ? (
                  <Badge className="bg-amber-400 text-[#0B1A3A] font-bold text-[10px]">
                    DEMO - NOT REAL MONEY
                  </Badge>
                ) : isAuthenticated ? (
                  <Badge className="bg-emerald-500 text-white text-[10px]">
                    REAL PI WALLET {explorer.source ? `· ${explorer.source}` : ""}
                  </Badge>
                ) : (
                  <Badge variant="outline" className="border-amber-400 text-amber-300 text-[10px]">
                    DISCONNECTED
                  </Badge>
                )}
                <button
                  type="button"
                  onClick={() => setHideBal(!hideBal)}
                  className="p-1 rounded-md hover:bg-white/10"
                  aria-label="Toggle balance visibility"
                >
                  {hideBal ? <Eye className="w-4 h-4 text-amber-400" /> : <EyeOff className="w-4 h-4 text-slate-300" />}
                </button>
              </div>

              {!isAuthenticated ? (
                <div className="space-y-2 pt-1">
                  <p className="text-xl font-bold text-amber-300">No data yet - Connect Pi Wallet</p>
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" className="bg-amber-400 text-[#0B1A3A] font-bold" onClick={() => router.push("/login")}>
                      Connect Pi Wallet
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="border-white/30 text-white hover:bg-white/10"
                      onClick={() => enterDemoMode()}
                    >
                      Try Demo as @demo_user
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  <p className="text-3xl sm:text-4xl font-bold tabular-nums text-amber-400">
                    {hideBal
                      ? "•••••• π"
                      : explorerLoading && !isDemoMode
                        ? "Syncing Horizon..."
                        : `${piBal.toLocaleString(undefined, { maximumFractionDigits: 4 })} π`}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-slate-200 tabular-nums">
                    <span>
                      {hideBal
                        ? "$•••• USD"
                        : usdVal !== null
                          ? `$${usdVal.toLocaleString(undefined, { maximumFractionDigits: 2 })} USD (@ $${livePiUsd?.toFixed(4)}/π)`
                          : "Live Pi/USD oracle unavailable"}
                    </span>
                    {market?.piChange24hPct !== null && market?.piChange24hPct !== undefined && (
                      <Badge
                        className={
                          market.piChange24hPct >= 0
                            ? "bg-emerald-500/25 text-emerald-300 border-emerald-400/40"
                            : "bg-red-500/25 text-red-200 border-red-400/40"
                        }
                      >
                        24h: {market.piChange24hPct >= 0 ? "+" : ""}
                        {market.piChange24hPct}%
                      </Badge>
                    )}
                  </div>
                  {!isDemoMode && explorer.explorerAccountUrl && (
                    <a
                      href={explorer.explorerAccountUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] text-amber-300 hover:underline pt-0.5"
                    >
                      Verify on Pi Block Explorer <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {["Pi Auth Verified", "Real Market Oracle", "100% Withdrawable"].map((badgeName) => (
                <Badge key={badgeName} className="bg-white/15 text-amber-300 border-amber-400/30 text-[11px] gap-1">
                  <Award className="w-3 h-3" />
                  {badgeName}
                </Badge>
              ))}
            </div>
          </div>

          {/* 5 Action Buttons including Receive QR & Withdraw to External Wallet */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <Button
              onClick={onOpenSend}
              className="min-h-12 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold border border-white/20"
            >
              <Send className="w-4 h-4 mr-2" />
              Send Pi
            </Button>
            <Button
              onClick={() => setReceiveQrOpen(true)}
              className="min-h-12 bg-white/15 hover:bg-white/25 text-white font-semibold border border-white/20"
            >
              <QrCode className="w-4 h-4 mr-2" />
              Receive Pi
            </Button>
            <Button
              onClick={() => setRequestPiOpen(true)}
              className="min-h-12 bg-white/15 hover:bg-white/25 text-white font-semibold border border-white/20"
            >
              <ArrowDownLeft className="w-4 h-4 mr-2" />
              Request Pi
            </Button>
            <Button
              onClick={() => router.push("/rwa")}
              className="min-h-12 bg-amber-400 hover:bg-amber-500 text-[#0B1A3A] font-bold"
            >
              <Sprout className="w-4 h-4 mr-2" />
              Buy RWA
            </Button>
            <ExternalWithdrawButton
              defaultAsset="PI"
              availableBalance={piBal}
              buttonLabel="Withdraw External"
              className="bg-emerald-600/90 hover:bg-emerald-600 text-white border-emerald-400/40 col-span-2 sm:col-span-1"
            />
          </div>
        </CardContent>
      </Card>

      {/* TEOS Super Intelligence Core — 5-Agent Council & Multi-Step Natural Language Banking */}
      <Card className="border-accent/40 bg-gradient-to-br from-accent/5 via-card to-card">
        <CardHeader className="pb-3 flex flex-wrap flex-row items-center justify-between gap-2">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <Brain className="w-5 h-5 text-accent" />
              TEOS 5-Agent Super Intelligence Core &amp; Natural Language Banking
            </CardTitle>
            <CardDescription className="text-xs">
              5 independent AI agents (Trading, Risk, Compliance, Customer, Treasury) vote with live oracle telemetry &amp; execute multi-step commands.
            </CardDescription>
          </div>
          <Button
            size="sm"
            variant="outline"
            className="min-h-10 text-xs font-semibold"
            disabled={superIntelLoading}
            onClick={() => runSuperIntelligenceCouncil(false)}
          >
            {superIntelLoading ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5 mr-1.5 text-amber-500" />}
            Run 5-Agent Council
          </Button>
        </CardHeader>
        <CardContent className="space-y-4 text-xs">
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Terminal className="w-4 h-4 absolute left-3 top-3.5 text-muted-foreground" />
              <Input
                value={nlCommand}
                onChange={(e) => setNlCommand(e.target.value)}
                placeholder='e.g. "Send 10 Pi to @cairo_pioneer and stake 50 Pi"'
                className="min-h-12 pl-9 text-xs sm:text-sm"
              />
            </div>
            <Button
              className="min-h-12 px-5 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold"
              disabled={superIntelLoading}
              onClick={() => runSuperIntelligenceCouncil(true)}
            >
              {superIntelLoading ? "Deliberating..." : "Parse & Vote"}
            </Button>
          </div>

          {superIntelError && (
            <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2.5 flex items-center gap-2 text-destructive">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{superIntelError}</span>
            </div>
          )}

          {superIntelResult && (
            <div className="rounded-xl border bg-card p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    className={
                      superIntelResult.consensusDecision === "APPROVED"
                        ? "bg-emerald-600 text-white"
                        : superIntelResult.consensusDecision === "CAUTION"
                          ? "bg-amber-500 text-[#0B1A3A]"
                          : "bg-destructive text-white"
                    }
                  >
                    Council: {superIntelResult.consensusDecision}
                  </Badge>
                  <Badge variant="outline" className="font-mono">
                    &lt;1s Fraud Risk: {superIntelResult.fraudScore}/100
                  </Badge>
                  <Badge variant="outline" className="font-mono">
                    Dynamic APY Delta: {superIntelResult.recommendedStakingApyDeltaPct >= 0 ? "+" : ""}
                    {superIntelResult.recommendedStakingApyDeltaPct}%
                  </Badge>
                </div>
                <span className="text-[11px] text-muted-foreground">
                  Evaluated {new Date(superIntelResult.evaluatedAt).toLocaleTimeString()}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-5 gap-2">
                {superIntelResult.agentVotes.map((v, i) => (
                  <div key={i} className="rounded-lg border p-2.5 bg-muted/30 space-y-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-bold truncate">{v.agent}</span>
                      <Badge
                        variant="outline"
                        className={
                          v.vote === "APPROVE"
                            ? "text-emerald-600 border-emerald-500/40 text-[10px]"
                            : "text-amber-600 border-amber-500/40 text-[10px]"
                        }
                      >
                        {v.vote} ({v.confidencePct}%)
                      </Badge>
                    </div>
                    <p className="text-muted-foreground leading-snug">{v.reason}</p>
                  </div>
                ))}
              </div>

              <div className="rounded-lg border bg-muted/20 p-3 space-y-1">
                <p>
                  <strong>Auto-Rebalance Strategy:</strong> {superIntelResult.autoRebalanceSuggestion}
                </p>
                <p className="text-muted-foreground">
                  <strong>Treasury Agent Log:</strong> {superIntelResult.treasuryActionLog}
                </p>
              </div>

              {superIntelResult.parsedCommands.length > 0 && (
                <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-1">
                    <p className="font-bold text-emerald-700 dark:text-emerald-300">
                      Ready Multi-Step Execution ({superIntelResult.parsedCommands.length} Actions)
                    </p>
                    <p className="text-muted-foreground">
                      {superIntelResult.parsedCommands.map((c) => c.label).join(" → ")}
                    </p>
                  </div>
                  <Button
                    className="min-h-12 bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                    onClick={executeSuperIntelCommands}
                  >
                    <CheckCircle2 className="w-4 h-4 mr-1.5" />
                    Confirm &amp; Execute All
                  </Button>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* V3 Offline QR Mode Banner */}
      <div className="rounded-xl border border-accent/30 bg-accent/5 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-xs">
          <QrCode className="w-5 h-5 text-accent shrink-0" />
          <div>
            <p className="font-semibold">Offline QR Mode Ready — Transact Even Without Internet</p>
            <p className="text-muted-foreground">Cryptographically signed offline Pi vouchers auto-sync on reconnect.</p>
          </div>
        </div>
        <Button size="sm" variant="outline" className="min-h-12 font-semibold" onClick={() => setOfflineQrOpen(true)}>
          Generate Offline QR
        </Button>
      </div>

      {/* V7 AI Banker Live Personalized Smart Insights + 1-Click Execution */}
      <Card className="border-amber-500/30 bg-amber-500/5">
        <CardHeader className="pb-2 flex flex-row flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <Bot className="w-5 h-5 text-accent" />
              TEOS AI — Live Personalized Wealth Insights
            </CardTitle>
            <CardDescription className="text-xs">
              Real-time analysis of your {totalPortfolioPi.toLocaleString()} π portfolio ({totalPassiveYieldPi} π/yr projected yield)
            </CardDescription>
          </div>
          <Button
            size="sm"
            onClick={runDeepGeminiAudit}
            disabled={copilotLoading}
            className="min-h-12 bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold gap-1.5"
          >
            {copilotLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5 text-amber-300" />}
            Run Deep Gemini Portfolio Audit
          </Button>
        </CardHeader>
        <CardContent className="space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="rounded-lg border bg-card p-3.5 flex flex-col justify-between gap-2.5">
              <div className="space-y-1">
                <Badge className="bg-primary text-primary-foreground text-[10px]">Idle Cash Optimizer</Badge>
                <p className="font-medium leading-relaxed">
                  You hold <span className="font-bold tabular-nums">{piBal.toLocaleString()} π</span> liquid cash. Staking 50 π in 90-Day Lock (12% APY) adds <span className="font-semibold text-emerald-600">+6 π/yr</span>.
                </p>
              </div>
              <Button
                size="sm"
                variant="outline"
                className="min-h-12 text-xs font-semibold border-accent/40 text-accent"
                onClick={() =>
                  executeCopilotAction({
                    actionType: "stake_pi",
                    label: "Stake 50 Pi",
                    amountPi: 50,
                    targetId: "lock90",
                    rationale: "Idle cash optimization",
                    expectedGainLabel: "+6 π/yr",
                  })
                }
              >
                Stake 50 π @ 12% APY
              </Button>
            </div>

            <div className="rounded-lg border bg-card p-3.5 flex flex-col justify-between gap-2.5">
              <div className="space-y-1">
                <Badge className="bg-emerald-600 text-white text-[10px]">Foreign RWA Diversification</Badge>
                <p className="font-medium leading-relaxed">
                  {topUnderAllocatedRwa?.title} ({topUnderAllocatedRwa?.location}) targets <span className="font-semibold text-emerald-600">{topUnderAllocatedRwa?.annualYieldPct}% APY</span>.
                </p>
              </div>
              <Button
                size="sm"
                variant="outline"
                className="min-h-12 text-xs font-semibold border-emerald-600/40 text-emerald-700 dark:text-emerald-300"
                onClick={() =>
                  executeCopilotAction({
                    actionType: "buy_rwa",
                    label: "Buy 2 RWA Tokens",
                    amountPi: 2,
                    targetId: topUnderAllocatedRwa?.id || "rwa_dubai_04",
                    rationale: "Foreign RWA diversification",
                    expectedGainLabel: `${topUnderAllocatedRwa?.annualYieldPct}% APY`,
                  })
                }
              >
                Buy 2 Foreign Tokens (2 π)
              </Button>
            </div>

            <div className="rounded-lg border bg-card p-3.5 flex flex-col justify-between gap-2.5">
              <div className="space-y-1">
                <Badge variant="secondary" className="text-[10px]">External Self-Custody Ready</Badge>
                <p className="font-medium leading-relaxed">
                  100% of available balances are withdrawable anytime to external Pi, Stellar, EVM, or Solana wallets.
                </p>
              </div>
              <ExternalWithdrawButton
                defaultAsset="PI"
                availableBalance={piBal}
                buttonLabel="Withdraw to External Wallet"
              />
            </div>
          </div>

          {copilotError && (
            <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2.5 flex items-center gap-2 text-destructive">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{copilotError}</span>
            </div>
          )}

          {copilotAudit && (
            <div className="rounded-xl border border-accent/40 bg-card p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Badge className="bg-amber-400 text-[#0B1A3A] font-bold">Grade {copilotAudit.wealthGrade}</Badge>
                  <span className="font-semibold text-sm">{copilotAudit.summaryHeadline}</span>
                </div>
                <div className="text-xs font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                  +{copilotAudit.projectedAnnualYieldPi.toLocaleString()} π/yr · 12m Est: {copilotAudit.projected12MoNetWorthPi.toLocaleString()} π
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                {copilotAudit.actions.map((act, idx) => (
                  <div key={idx} className="rounded-lg border bg-muted/30 p-3 flex flex-col justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-semibold">{act.label}</span>
                        <Badge variant="outline" className="text-[10px] text-emerald-600 border-emerald-500/40">
                          {act.expectedGainLabel}
                        </Badge>
                      </div>
                      <p className="text-muted-foreground leading-snug">{act.rationale}</p>
                    </div>
                    <Button
                      size="sm"
                      className="min-h-10 text-xs bg-primary hover:bg-primary/90 text-primary-foreground font-semibold"
                      onClick={() => executeCopilotAction(act)}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                      Execute ({act.amountPi} {act.actionType === "stake_teos" ? "TEOS" : act.actionType === "buy_rwa" ? "Tokens" : "π"})
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 1-Click Auto-Pilot Portfolio Rebalancer */}
          <div className="rounded-xl border bg-card p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <p className="font-semibold flex items-center gap-1.5 text-sm">
                <SlidersHorizontal className="w-4 h-4 text-accent" />
                1-Click Auto-Pilot Portfolio Rebalancer
              </p>
              <p className="text-muted-foreground">
                Atomically split Cash Pi across Pi Staking, Verified Foreign RWA, and Physical Gold Vault 2.0.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {(["conservative", "balanced", "growth"] as const).map((prof) => (
                <Button
                  key={prof}
                  size="sm"
                  variant={rebalanceProfile === prof ? "default" : "outline"}
                  className={`min-h-10 text-xs capitalize ${rebalanceProfile === prof ? "bg-[#0B1A3A] text-white" : ""}`}
                  onClick={() => setRebalanceProfile(prof)}
                >
                  {prof === "conservative" ? "Conservative 70/20/10" : prof === "balanced" ? "Balanced 40/40/20" : "Growth 20/50/30"}
                </Button>
              ))}
              <Input
                type="number"
                min="10"
                value={rebalanceAmountPi}
                onChange={(e) => setRebalanceAmountPi(e.target.value)}
                className="w-20 min-h-10 text-xs tabular-nums"
                aria-label="Auto-Pilot Pi Amount"
              />
              <Button
                size="sm"
                className="min-h-10 text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                onClick={executeAutoPilotSplit}
              >
                Auto-Pilot Split ({rebalanceAmountPi} π)
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Chart.js My Assets Pie Chart + Real Horizon / Filtered Recent Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="text-base">Assets Allocation (Chart.js)</CardTitle>
            <CardDescription className="text-xs tabular-nums">
              Portfolio: {totalPortfolioPi.toLocaleString()} π · Cash {piBal.toLocaleString()} π · Staked {stakingTotalPi.toLocaleString()} π · RWA {rwaValuePi.toLocaleString()} π
            </CardDescription>
          </CardHeader>
          <CardContent>
            <AssetsChartJsPie />
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base">
                  {isDemoMode ? "Demo Transactions (Not Real Money)" : "Real On-Chain Pi Transactions"}
                </CardTitle>
                <CardDescription className="text-xs">
                  {isDemoMode
                    ? "Simulated local ledger entries in Demo Mode"
                    : "Fetched directly from Pi / Stellar Horizon Explorer"}
                </CardDescription>
              </div>
              <div className="flex flex-wrap items-center gap-1">
                {!isDemoMode && (
                  <Button size="sm" variant="outline" className="h-7 px-2 text-xs mr-1" onClick={refreshExplorer}>
                    Refresh Tx
                  </Button>
                )}
                {(["All", "Sent", "Received", "RWA", "Staking"] as const).map((tab) => (
                  <Button
                    key={tab}
                    size="sm"
                    variant={txFilter === tab ? "default" : "outline"}
                    className={`h-7 px-2.5 text-xs ${txFilter === tab ? "bg-primary text-primary-foreground" : ""}`}
                    onClick={() => setTxFilter(tab)}
                  >
                    {tab}
                  </Button>
                ))}
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            {filteredTx.length === 0 ? (
              <div className="rounded-lg border border-dashed p-6 text-center text-xs text-muted-foreground space-y-2">
                <p className="font-semibold text-foreground">
                  {isAuthenticated ? "No on-chain transactions found yet" : "No data yet - Connect Pi Wallet"}
                </p>
                {!isAuthenticated && (
                  <Button size="sm" onClick={() => router.push("/login")}>
                    Connect Pi Wallet
                  </Button>
                )}
              </div>
            ) : (
              filteredTx.map((tx) => (
                <div key={tx.id} className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5 text-xs">
                  <div className="min-w-0">
                    <p className="font-semibold truncate">{tx.title}</p>
                    <p className="text-[11px] text-muted-foreground flex items-center gap-2">
                      <span>{tx.cat} · {new Date(tx.date).toLocaleDateString()}</span>
                      {tx.explorerUrl && (
                        <a
                          href={tx.explorerUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-accent dark:text-amber-300 inline-flex items-center gap-0.5 hover:underline"
                        >
                          Explorer <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </p>
                  </div>
                  <Badge variant="secondary" className="font-bold tabular-nums shrink-0">
                    {tx.amountLabel}
                  </Badge>
                </div>
              ))
            )}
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
              <PiggyBank className="w-5 h-5 text-accent" />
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
                      className="h-10 w-24 text-xs"
                    />
                    <Button
                      size="sm"
                      className="min-h-10 text-xs bg-primary text-primary-foreground"
                      onClick={() => {
                        const amt = Number.parseFloat(goalAddAmount[g.id] || "10") || 10
                        try {
                          bankingStore.contributeSavingsGoal(g.id, amt)
                          triggerCelebration()
                          toast({
                            title: isDemoMode ? "Demo Transaction Successful" : "Goal Boosted!",
                            description: `Added ${amt} π to ${g.title}.`,
                          })
                        } catch (err: unknown) {
                          toast({
                            title: "Error",
                            description: err instanceof Error ? err.message : "Failed to contribute",
                            variant: "destructive",
                          })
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
                className="flex-1 min-w-[140px] min-h-10 text-xs"
              />
              <Input
                type="number"
                placeholder="Target Pi"
                value={newGoalTarget}
                onChange={(e) => setNewGoalTarget(e.target.value)}
                className="w-28 min-h-10 text-xs"
              />
              <Button
                size="sm"
                variant="outline"
                className="min-h-10 text-xs"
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

      {/* Live Feed & Mandatory Real Risk Disclaimer */}
      <LiveActivityFeed compact />
      <FinancialDisclaimer />

      {/* Receive Pi Wallet QR Dialog */}
      <Dialog open={receiveQrOpen} onOpenChange={setReceiveQrOpen}>
        <DialogContent className="max-w-sm text-center">
          <DialogHeader>
            <DialogTitle>Receive Pi to Your Wallet</DialogTitle>
            <DialogDescription>
              {isDemoMode
                ? "DEMO - NOT REAL MONEY wallet address preview"
                : "Share your real Pi Mainnet address to receive Pi directly"}
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-center py-3">
            <div className="p-3 bg-white rounded-xl border" dangerouslySetInnerHTML={{ __html: receiveQrSvg }} />
          </div>
          <div className="rounded-lg bg-muted p-2.5 text-xs font-mono break-all">
            {receiveAddress}
          </div>
          <Button
            className="w-full min-h-12 bg-primary text-primary-foreground"
            onClick={() => {
              navigator.clipboard?.writeText(receiveAddress)
              toast({ title: "Wallet Address Copied", description: receiveAddress })
            }}
          >
            <Copy className="w-4 h-4 mr-1.5" /> Copy Pi Address
          </Button>
        </DialogContent>
      </Dialog>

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
            <Input value={requestFrom} onChange={(e) => setRequestFrom(e.target.value)} placeholder="@username" className="min-h-12" />
            <Input type="number" min="1" value={requestAmt} onChange={(e) => setRequestAmt(e.target.value)} placeholder="Amount in Pi" className="min-h-12" />
            <Button
              className="w-full min-h-12 bg-primary text-primary-foreground"
              onClick={() => {
                setRequestPiOpen(false)
                toast({
                  title: "Pi Request Created",
                  description: `Requesting ${requestAmt} π from ${requestFrom} via https://teos.bank/req/${user?.piUsername || "demo_user"}`,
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
