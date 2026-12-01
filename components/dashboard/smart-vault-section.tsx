"use client"

import type React from "react"
import { useEffect, useState } from "react"
import { bankingStore, useBankingStore, VAULT_APY_BY_DAYS } from "@/lib/banking-store"
import { useAuth } from "@/contexts/auth-context"
import { ConfettiCelebration } from "@/components/confetti-celebration"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Vault, Lock, Unlock, Trophy, Timer, AlertTriangle, Plus } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

function formatCountdown(unlockIso: string, nowMs: number): string {
  const diff = Math.max(0, new Date(unlockIso).getTime() - nowMs)
  const days = Math.floor(diff / 86400000)
  const hours = Math.floor((diff % 86400000) / 3600000)
  const mins = Math.floor((diff % 3600000) / 60000)
  const secs = Math.floor((diff % 60000) / 1000)
  return `${days}d ${hours.toString().padStart(2, "0")}h ${mins.toString().padStart(2, "0")}m ${secs.toString().padStart(2, "0")}s`
}

function calcLiveProfitPi(amountPi: number, apyPct: number, lockedAtIso: string, nowMs: number): string {
  const elapsedYears = Math.max(0, (nowMs - new Date(lockedAtIso).getTime()) / (365 * 86400000))
  return (amountPi * (apyPct / 100) * elapsedYears).toFixed(6)
}

export function SmartVaultSection() {
  const { isDemoMode } = useAuth()
  const state = useBankingStore()
  const { toast } = useToast()

  const [nowMs, setNowMs] = useState(() => Date.now())
  const [lockOpen, setLockOpen] = useState(false)
  const [lockAmount, setLockAmount] = useState("50")
  const [lockDays, setLockDays] = useState<30 | 90 | 180 | 365>(90)
  const [lockLabel, setLockLabel] = useState("")
  const [earlyUnlockId, setEarlyUnlockId] = useState<string | null>(null)
  const [showConfetti, setShowConfetti] = useState(false)

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])

  const activeVaults = isDemoMode ? state.smartVaults.filter((v) => v.status === "active") : []
  const earlyTarget = state.smartVaults.find((v) => v.id === earlyUnlockId)

  const handleLockSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!isDemoMode) {
      toast({
        title: "Use Pi Staking Page for Real Mode",
        description: "Open /staking to sign smart-vault staking via Pi Browser.",
      })
      return
    }
    try {
      const vault = bankingStore.lockPiInVault(Number.parseFloat(lockAmount), lockDays, lockLabel)
      setLockOpen(false)
      setLockLabel("")
      setShowConfetti(true)
      toast({
        title: "DEMO - NOT REAL MONEY: Smart Vault Locked",
        description: `${vault.amountPi} π locked for ${vault.durationDays} days at ${vault.apyPct}% APY.`,
      })
    } catch (err: unknown) {
      toast({ title: "Vault Lock Failed", description: err instanceof Error ? err.message : "Failed.", variant: "destructive" })
    }
  }

  const handleConfirmEarlyUnlock = () => {
    if (!earlyTarget) return
    try {
      const res = bankingStore.unlockSmartVault(earlyTarget.id, true)
      setEarlyUnlockId(null)
      toast({
        title: "DEMO Vault Unlocked Early",
        description: `Returned ${res.netPi} π to demo wallet (10% penalty: ${res.penaltyPi} π).`,
      })
    } catch (err: unknown) {
      toast({ title: "Unlock Blocked", description: err instanceof Error ? err.message : "Failed.", variant: "destructive" })
    }
  }

  return (
    <div className="space-y-5">
      <ConfettiCelebration active={showConfetti} onComplete={() => setShowConfetti(false)} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-7 border-[#593B8B]/25">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Vault className="w-4 h-4 text-[#593B8B]" />
                    TEOS Smart Vault (Time-Locked Savings)
                  </CardTitle>
                  {isDemoMode && <Badge className="bg-amber-400 text-[#0B1A3A] text-[10px] font-bold">DEMO - NOT REAL MONEY</Badge>}
                </div>
                <CardDescription>
                  30d (4% APY) · 90d (8% APY) · 180d (12% APY) · 365d (18% APY)
                </CardDescription>
              </div>
              <Button
                onClick={() => setLockOpen(true)}
                className="min-h-12 bg-[#593B8B] hover:bg-[#492e75] text-white"
              >
                <Plus className="w-4 h-4 mr-1.5" />
                Lock Pi in Vault
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {activeVaults.length === 0 ? (
              <p className="text-sm text-muted-foreground py-6 text-center">
                {isDemoMode
                  ? "No active Demo Smart Vaults. Tap Lock Pi in Vault to simulate."
                  : "No active on-chain Smart Vaults yet — connect Pi Wallet in Pi Browser or switch to Demo Mode."}
              </p>
            ) : (
              activeVaults.map((v) => (
                <div key={v.id} className="rounded-xl border p-4 bg-muted/20 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-sm">{v.label}</p>
                        <Badge className="bg-emerald-600 text-white">{v.apyPct}% APY</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Unlocks: {new Date(v.unlockAt).toLocaleDateString()} ({v.durationDays} days)
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      className="min-h-10 text-xs text-amber-700 dark:text-amber-300 border-amber-500/40"
                      onClick={() => setEarlyUnlockId(v.id)}
                    >
                      <Unlock className="w-3.5 h-3.5 mr-1" />
                      Early Unlock
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                    <div className="rounded-lg border bg-background p-2.5">
                      <p className="text-muted-foreground">Locked Amount</p>
                      <p className="text-base font-bold tabular-nums">{v.amountPi.toLocaleString()} π</p>
                    </div>
                    <div className="rounded-lg border bg-background p-2.5">
                      <p className="text-muted-foreground flex items-center gap-1">
                        <Timer className="w-3 h-3" /> Unlock Countdown
                      </p>
                      <p className="text-sm font-mono font-bold tabular-nums text-[#593B8B] dark:text-[#c4a7f7]">
                        {formatCountdown(v.unlockAt, nowMs)}
                      </p>
                    </div>
                    <div className="rounded-lg border bg-emerald-500/5 border-emerald-500/30 p-2.5">
                      <p className="text-muted-foreground">Demo Accrued</p>
                      <p className="text-sm font-mono font-bold tabular-nums text-emerald-600">
                        +{calcLiveProfitPi(v.amountPi, v.apyPct, v.lockedAt, nowMs)} π
                      </p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-500" />
              Vault Leaderboard
            </CardTitle>
            <CardDescription className="text-xs">
              {isDemoMode ? "Demo Mode Top Pioneer Preview" : "Live on-chain vault rankings populate as Mainnet locks settle"}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-1.5 max-h-[22rem] overflow-y-auto">
            {!isDemoMode ? (
              <div className="rounded-lg border border-dashed p-6 text-center text-xs text-muted-foreground">
                No verified Mainnet leaderboard records yet.
              </div>
            ) : (
              state.vaultLeaderboard.map((entry) => (
                <div
                  key={entry.rank}
                  className="flex items-center justify-between rounded-lg border px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center font-bold shrink-0 ${
                        entry.rank <= 3 ? "bg-amber-500 text-white" : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {entry.rank}
                    </span>
                    <div className="min-w-0">
                      <p className="font-semibold truncate">{entry.piUsername}</p>
                      <p className="font-mono text-[11px] text-muted-foreground">{entry.maskedWallet}</p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-bold tabular-nums text-[#593B8B] dark:text-[#c4a7f7]">
                      {entry.lockedPi.toLocaleString()} π
                    </p>
                    <p className="text-[10px] text-muted-foreground">{entry.tier}</p>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={lockOpen} onOpenChange={setLockOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Lock Pi in Smart Vault</DialogTitle>
            <DialogDescription>
              Select lock duration &amp; amount.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleLockSubmit} className="space-y-4">
            <div>
              <Label className="text-xs">Vault Duration &amp; APY</Label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-1.5">
                {([30, 90, 180, 365] as const).map((days) => (
                  <button
                    key={days}
                    type="button"
                    onClick={() => setLockDays(days)}
                    className={`rounded-lg border p-2.5 text-center text-xs transition-colors ${
                      lockDays === days
                        ? "border-[#593B8B] bg-[#593B8B]/10 font-bold text-[#593B8B] dark:text-[#c4a7f7]"
                        : "hover:bg-muted"
                    }`}
                  >
                    <p>{days} Days</p>
                    <p className="text-emerald-600">{VAULT_APY_BY_DAYS[days]}% APY</p>
                  </button>
                ))}
              </div>
            </div>
            <div>
              <Label className="text-xs">Amount (π)</Label>
              <Input
                type="number"
                min="1"
                step="0.5"
                value={lockAmount}
                onChange={(e) => setLockAmount(e.target.value)}
                required
              />
            </div>
            <div>
              <Label className="text-xs">Vault Label (Optional)</Label>
              <Input
                placeholder="e.g., Family Savings 2027"
                value={lockLabel}
                onChange={(e) => setLockLabel(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" className="min-h-12" onClick={() => setLockOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" className="min-h-12 bg-[#593B8B] hover:bg-[#492e75] text-white">
                <Lock className="w-4 h-4 mr-1.5" />
                {isDemoMode ? "Confirm Demo Lock" : "Open Pi Staking"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(earlyUnlockId)} onOpenChange={(o) => !o && setEarlyUnlockId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-amber-600 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5" />
              Early Unlock Penalty Warning (10% Fee)
            </DialogTitle>
            <DialogDescription>
              Breaking a Smart Vault before its unlock date deducts a <strong>10% early unlock penalty fee</strong>.
            </DialogDescription>
          </DialogHeader>
          {earlyTarget && (
            <div className="rounded-lg border bg-amber-500/10 p-3 text-xs space-y-1">
              <p>
                <strong>Vault:</strong> {earlyTarget.label}
              </p>
              <p>
                <strong>Locked Principal:</strong> {earlyTarget.amountPi} π
              </p>
              <p className="text-destructive font-semibold">
                10% Early Fee Deducted: -{(earlyTarget.amountPi * 0.1).toFixed(2)} π
              </p>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" className="min-h-12" onClick={() => setEarlyUnlockId(null)}>
              Keep Locked
            </Button>
            <Button variant="destructive" className="min-h-12" onClick={handleConfirmEarlyUnlock}>
              Accept 10% Fee &amp; Unlock
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
