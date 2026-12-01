"use client"

import { useCallback, useEffect, useState } from "react"
import { useAuth } from "@/contexts/auth-context"
import { useLiveMarket } from "@/hooks/use-live-market"
import { TEOS_MINT, TEOS_SOLSCAN_URL, isValidSolanaAddress } from "@/lib/teos-contract"
import { bankingStore, useBankingStore } from "@/lib/banking-store"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Brain, Clock, Coins, ExternalLink, Lock, RefreshCw, Sparkles, Unlock } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface PoolInfo {
  lockDays: 30 | 90 | 365
  apyPct: number
  earlyUnstakePenaltyPct: number
}

interface StakeRow {
  id: string
  username: string
  solanaWallet: string
  sourceType: "solana_spl" | "ipo_balance"
  amountTeos: number
  lockDays: 30 | 90 | 365
  apyPct: number
  startDate: string
  endDate: string
  status: "active" | "unstaked" | "unstaked_early"
  depositTxHash: string
  unstakeTxHash: string | null
  claimedTeos: number
  accruedRewardTeos: number
  claimTxs: Array<{ amountTeos: number; txHash: string; explorerUrl: string; createdAt: string }>
}

function formatCountdown(endIso: string, nowMs: number): string {
  const diff = new Date(endIso).getTime() - nowMs
  if (diff <= 0) return "Matured — 0% penalty"
  const days = Math.floor(diff / 86_400_000)
  const hrs = Math.floor((diff % 86_400_000) / 3_600_000)
  const mins = Math.floor((diff % 3_600_000) / 60_000)
  return `${days}d ${hrs}h ${mins}m left`
}

export function TeosStakingPanel({ onSuccess }: { onSuccess?: () => void }) {
  const { isDemoMode, isAuthenticated } = useAuth()
  const state = useBankingStore()
  const { explorer } = useLiveMarket()
  const { toast } = useToast()

  const [pools, setPools] = useState<PoolInfo[]>([
    { lockDays: 30, apyPct: 10, earlyUnstakePenaltyPct: 10 },
    { lockDays: 90, apyPct: 15, earlyUnstakePenaltyPct: 10 },
    { lockDays: 365, apyPct: 20, earlyUnstakePenaltyPct: 10 },
  ])
  const [stakes, setStakes] = useState<StakeRow[]>([])
  const [stakingVault, setStakingVault] = useState<string | null>(null)
  const [ipoBalanceTeos, setIpoBalanceTeos] = useState(0)
  const [totalStakedTeos, setTotalStakedTeos] = useState(0)
  const [totalAccruedTeos, setTotalAccruedTeos] = useState(0)
  const [globalKillSwitch, setGlobalKillSwitch] = useState(false)

  const [lockDays, setLockDays] = useState<30 | 90 | 365>(90)
  const [sourceType, setSourceType] = useState<"solana_spl" | "ipo_balance">("ipo_balance")
  const [amountTeos, setAmountTeos] = useState("100")
  const [solanaWallet, setSolanaWallet] = useState("")
  const [depositTxHash, setDepositTxHash] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [earlyConfirmStake, setEarlyConfirmStake] = useState<StakeRow | null>(null)
  const [nowMs, setNowMs] = useState(() => Date.now())

  const loadStaking = useCallback(async () => {
    try {
      const res = await fetch("/api/teos/stake", { cache: "no-store" })
      if (!res.ok) return
      const data = await res.json()
      if (Array.isArray(data.pools)) setPools(data.pools)
      if (Array.isArray(data.stakes)) setStakes(data.stakes)
      setStakingVault(data.stakingVaultAddress || null)
      setIpoBalanceTeos(Number(data.totals?.ipoBalanceTeos || 0))
      setTotalStakedTeos(Number(data.totals?.stakedTeos || 0))
      setTotalAccruedTeos(Number(data.totals?.accruedRewardTeos || 0))
      setGlobalKillSwitch(Boolean(data.globalKillSwitch))
    } catch {
      // keep existing
    }
  }, [])

  useEffect(() => {
    void loadStaking()
    const refresh = setInterval(() => void loadStaking(), 30_000)
    const tick = setInterval(() => setNowMs(Date.now()), 10_000)
    return () => {
      clearInterval(refresh)
      clearInterval(tick)
    }
  }, [loadStaking])

  const selectedPool = pools.find((p) => p.lockDays === lockDays) || pools[1]
  const parsedAmount = Number.parseFloat(amountTeos) || 0
  const piBal = isDemoMode
    ? state.wallets.find((w) => w.currency === "PI")?.availableBalance ?? 0
    : explorer.balancePi ?? 0
  const availableTeos = isDemoMode ? state.v3.ipoState.userTeosCoins : ipoBalanceTeos
  const recommendedStake = Math.max(0, Math.round(availableTeos * 0.4))

  const handleStake = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isDemoMode) {
      try {
        const amt = Number.parseInt(amountTeos, 10) || 0
        bankingStore.stakeTeosCoins(amt)
        toast({
          title: "DEMO - NOT REAL MONEY: TEOS Staked",
          description: `${amt} DEMO TEOS locked (${lockDays}d simulation). No real SPL tokens sent.`,
        })
      } catch (err: unknown) {
        toast({
          title: "Demo Stake Failed",
          description: err instanceof Error ? err.message : "Failed",
          variant: "destructive",
        })
      }
      return
    }

    if (!isAuthenticated) {
      toast({
        title: "Pi Auth Required",
        description: "Connect your Pi Wallet first before locking real $TEOS.",
        variant: "destructive",
      })
      return
    }
    if (!isValidSolanaAddress(solanaWallet)) {
      toast({ title: "Invalid Solana Address", description: "Enter a valid Solana wallet address.", variant: "destructive" })
      return
    }

    setSubmitting(true)
    try {
      const res = await fetch("/api/teos/stake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "stake",
          sourceType,
          amountTeos: parsedAmount,
          lockDays,
          solanaWallet: solanaWallet.trim(),
          depositTxHash: depositTxHash.trim(),
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || "Staking failed")
      toast({
        title: "$TEOS Staking Vault Locked",
        description: `${parsedAmount.toLocaleString()} TEOS locked for ${lockDays} days @ ${data.stake?.apyPct || selectedPool.apyPct}% APY.`,
      })
      setDepositTxHash("")
      await loadStaking()
      onSuccess?.()
    } catch (err: unknown) {
      toast({
        title: "Staking Error",
        description: err instanceof Error ? err.message : "Unable to lock stake.",
        variant: "destructive",
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleClaim = async (stakeId: string) => {
    setSubmitting(true)
    try {
      const res = await fetch("/api/teos/stake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "claim", stakeId }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || "Claim failed")
      toast({
        title: data.claimedTeos > 0 ? "SPL Rewards Sent" : "0 TEOS Claimable Yet",
        description:
          data.claimedTeos > 0
            ? `Transferred ${data.claimedTeos} TEOS on Solana (Tx: ${data.txHash}).`
            : data.message || "Accrual updates proportionally every second.",
      })
      await loadStaking()
      onSuccess?.()
    } catch (err: unknown) {
      toast({
        title: "Claim Failed",
        description: err instanceof Error ? err.message : "Failed",
        variant: "destructive",
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleUnstake = async (stake: StakeRow, confirmEarly: boolean) => {
    const isEarly = Date.now() < new Date(stake.endDate).getTime()
    if (isEarly && !confirmEarly) {
      setEarlyConfirmStake(stake)
      return
    }
    setSubmitting(true)
    try {
      const res = await fetch("/api/teos/stake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "unstake", stakeId: stake.id, confirmEarly }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || "Unstake failed")
      toast({
        title: isEarly ? "Early Unstake Executed (10% Penalty Applied)" : "Matured Stake Released",
        description: `Returned ${data.payoutTeos?.toLocaleString()} TEOS (Tx: ${data.txHash}).`,
      })
      setEarlyConfirmStake(null)
      await loadStaking()
      onSuccess?.()
    } catch (err: unknown) {
      toast({
        title: "Unstake Failed",
        description: err instanceof Error ? err.message : "Failed",
        variant: "destructive",
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-4">
      {isDemoMode && (
        <div className="rounded-xl border border-amber-500/50 bg-amber-500/15 px-4 py-2.5 text-xs font-bold text-amber-900 dark:text-amber-200">
          DEMO - NOT REAL MONEY — Simulated TEOS Staking. No real Solana SPL tokens will be locked or sent.
        </div>
      )}

      {/* AI Staking Advisor (suggestion only) */}
      <Card className="border-[#593B8B]/30 bg-[#593B8B]/5">
        <CardContent className="pt-4 pb-4 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-start gap-2.5">
            <Brain className="w-5 h-5 text-[#593B8B] shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-sm">AI $TEOS Staking Advisor (Suggestion Only)</p>
              <p className="text-muted-foreground">
                Based on your verified balance ({piBal.toLocaleString()} π &amp; {availableTeos.toLocaleString()} TEOS),{" "}
                {availableTeos > 0
                  ? `staking ~40% (${recommendedStake.toLocaleString()} TEOS) in the 90-day vault preserves liquid DAO voting power while targeting ${pools.find((p) => p.lockDays === 90)?.apyPct || 15}% APY.`
                  : "acquire $TEOS via the IPO or connect a Solana wallet holding $TEOS to evaluate lock durations."}
              </p>
            </div>
          </div>
          {availableTeos > 0 && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="min-h-12"
              onClick={() => {
                setLockDays(90)
                setAmountTeos(String(recommendedStake || 10))
              }}
            >
              Use 40% Suggestion ({recommendedStake} TEOS)
            </Button>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-6 border-[#593B8B]/25">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base flex items-center gap-2">
                  <Lock className="w-4 h-4 text-[#593B8B]" />
                  Lock $TEOS Vault (30 / 90 / 365 Days)
                </CardTitle>
                <CardDescription className="text-xs">
                  Mint: {TEOS_MINT.slice(0, 8)}…{TEOS_MINT.slice(-6)} · Early exit penalty: {selectedPool?.earlyUnstakePenaltyPct || 10}%
                </CardDescription>
              </div>
              {globalKillSwitch && <Badge variant="destructive">Kill Switch Active</Badge>}
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleStake} className="space-y-3">
              <div className="grid grid-cols-3 gap-2">
                {pools.map((p) => (
                  <Button
                    key={p.lockDays}
                    type="button"
                    variant={lockDays === p.lockDays ? "default" : "outline"}
                    className={`min-h-12 flex flex-col py-2 ${lockDays === p.lockDays ? "bg-[#593B8B] text-white" : ""}`}
                    onClick={() => setLockDays(p.lockDays)}
                  >
                    <span className="text-xs font-bold">{p.lockDays} Days</span>
                    <span className="text-[11px] opacity-90">{p.apyPct}% APY</span>
                  </Button>
                ))}
              </div>

              {!isDemoMode && (
                <div className="space-y-1.5">
                  <Label className="text-xs">Staking Asset Source</Label>
                  <Select value={sourceType} onValueChange={(v) => setSourceType(v as "solana_spl" | "ipo_balance")}>
                    <SelectTrigger className="min-h-12">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ipo_balance">
                        TEOS DB IPO Balance ({ipoBalanceTeos.toLocaleString()} TEOS)
                      </SelectItem>
                      <SelectItem value="solana_spl">
                        On-Chain Solana SPL Transfer to Vault
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div>
                <Label className="text-xs">Amount to Lock ($TEOS)</Label>
                <Input
                  type="number"
                  min="0.01"
                  step="any"
                  className="min-h-12 font-bold"
                  value={amountTeos}
                  onChange={(e) => setAmountTeos(e.target.value)}
                  required
                />
              </div>

              {!isDemoMode && (
                <div>
                  <Label className="text-xs">Your Solana Wallet Address (For Reward Payouts)</Label>
                  <Input
                    className="min-h-12 font-mono text-xs"
                    placeholder="Enter Solana Base58 wallet address"
                    value={solanaWallet}
                    onChange={(e) => setSolanaWallet(e.target.value)}
                    required
                  />
                </div>
              )}

              {!isDemoMode && sourceType === "solana_spl" && (
                <div className="space-y-2 rounded-lg border bg-muted/40 p-3 text-xs">
                  <p className="font-semibold">Send $TEOS SPL to Vault Address:</p>
                  <p className="font-mono break-all text-[11px]">
                    {stakingVault || "TEOS_STAKING_VAULT not configured on server"}
                  </p>
                  <div>
                    <Label className="text-xs">Solana Deposit Tx Signature</Label>
                    <Input
                      className="min-h-12 font-mono text-xs mt-1"
                      placeholder="Paste confirmed Solana Tx signature"
                      value={depositTxHash}
                      onChange={(e) => setDepositTxHash(e.target.value)}
                      required
                    />
                  </div>
                </div>
              )}

              <Button
                type="submit"
                disabled={submitting || (!isDemoMode && globalKillSwitch)}
                className="w-full min-h-12 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
              >
                <Sparkles className="w-4 h-4 mr-1.5" />
                {isDemoMode
                  ? `Demo Stake ${parsedAmount || 0} TEOS`
                  : `Lock ${parsedAmount || 0} $TEOS (${selectedPool?.apyPct || 20}% APY)`}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base flex items-center gap-2">
                  <Coins className="w-4 h-4 text-amber-500" />
                  My Real $TEOS Staking Positions
                </CardTitle>
                <CardDescription className="text-xs">
                  Reward formula: Amount × APY × (Elapsed / 31,536,000s) — never invented
                </CardDescription>
              </div>
              <Button type="button" variant="ghost" size="sm" className="min-h-12" onClick={() => void loadStaking()}>
                <RefreshCw className="w-4 h-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg border p-3">
                <p className="text-muted-foreground">Active Staked $TEOS</p>
                <p className="text-xl font-bold tabular-nums mt-0.5">
                  {(isDemoMode ? state.v3.ipoState.stakedTeosCoins : totalStakedTeos).toLocaleString()} TEOS
                </p>
              </div>
              <div className="rounded-lg border p-3 bg-emerald-500/10 border-emerald-500/30">
                <p className="text-muted-foreground">Accrued Claimable Reward</p>
                <p className="text-xl font-bold tabular-nums text-emerald-700 dark:text-emerald-300 mt-0.5">
                  {isDemoMode ? "0" : totalAccruedTeos.toFixed(6)} TEOS
                </p>
              </div>
            </div>

            {isDemoMode ? (
              <p className="text-muted-foreground text-center py-4 border rounded-lg border-dashed">
                DEMO MODE: {state.v3.ipoState.stakedTeosCoins.toLocaleString()} simulated TEOS staked. Switch to real Pi Auth for Solana SPL lock positions.
              </p>
            ) : stakes.length === 0 ? (
              <p className="text-muted-foreground text-center py-6 border rounded-lg border-dashed">
                No active $TEOS lock positions yet.
              </p>
            ) : (
              <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                {stakes.map((s) => (
                  <div key={s.id} className="rounded-lg border p-3 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-bold text-sm">
                          {s.amountTeos.toLocaleString()} TEOS · {s.lockDays}d ({s.apyPct}% APY)
                        </p>
                        <p className="text-muted-foreground flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {formatCountdown(s.endDate, nowMs)} · Unlocks {new Date(s.endDate).toLocaleDateString()}
                        </p>
                      </div>
                      <Badge className={s.status === "active" ? "bg-emerald-600 text-white" : "bg-muted text-foreground"}>
                        {s.status}
                      </Badge>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t">
                      <span>Accrued: <strong>{s.accruedRewardTeos.toFixed(6)} TEOS</strong></span>
                      <a
                        href={
                          s.sourceType === "solana_spl"
                            ? `https://solscan.io/tx/${encodeURIComponent(s.depositTxHash)}`
                            : TEOS_SOLSCAN_URL
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#593B8B] dark:text-amber-300 underline"
                      >
                        Explorer <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                    {s.status === "active" && (
                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="min-h-12"
                          disabled={submitting}
                          onClick={() => void handleClaim(s.id)}
                        >
                          Claim ({s.accruedRewardTeos > 0 ? s.accruedRewardTeos.toFixed(4) : "0"})
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="min-h-12"
                          disabled={submitting}
                          onClick={() => void handleUnstake(s, false)}
                        >
                          <Unlock className="w-3.5 h-3.5 mr-1" /> Unstake
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Early Unstake Penalty Confirmation Dialog */}
      <Dialog open={Boolean(earlyConfirmStake)} onOpenChange={(o) => !o && setEarlyConfirmStake(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Early Unstake (10% Penalty)</DialogTitle>
            <DialogDescription>
              This vault locks until{" "}
              {earlyConfirmStake ? new Date(earlyConfirmStake.endDate).toLocaleString() : ""}. Early unstaking deducts a{" "}
              10% penalty from principal.
            </DialogDescription>
          </DialogHeader>
          {earlyConfirmStake && (
            <div className="space-y-3 text-xs">
              <div className="rounded-lg border bg-destructive/10 border-destructive/30 p-3 space-y-1">
                <p>Principal Locked: <strong>{earlyConfirmStake.amountTeos.toLocaleString()} TEOS</strong></p>
                <p className="text-destructive">
                  Early Exit Penalty (10%):{" "}
                  <strong>-{(earlyConfirmStake.amountTeos * 0.1).toFixed(4)} TEOS</strong>
                </p>
                <p>
                  Net Principal Returned:{" "}
                  <strong>{(earlyConfirmStake.amountTeos * 0.9).toFixed(4)} TEOS</strong> (+{" "}
                  {earlyConfirmStake.accruedRewardTeos.toFixed(6)} accrued TEOS)
                </p>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" className="flex-1 min-h-12" onClick={() => setEarlyConfirmStake(null)}>
                  Keep Locked
                </Button>
                <Button
                  variant="destructive"
                  className="flex-1 min-h-12"
                  disabled={submitting}
                  onClick={() => void handleUnstake(earlyConfirmStake, true)}
                >
                  Confirm Early Unstake
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
