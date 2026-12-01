"use client"

import type React from "react"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/contexts/auth-context"
import { AppShell } from "@/components/app-shell"
import { bankingStore, convertToEGP, useBankingStore } from "@/lib/banking-store"
import type { Currency } from "@/lib/wallet"
import { determineApprovalTier, APPROVAL_THRESHOLDS } from "@/lib/wallet-types"
import { useLiveMarket } from "@/hooks/use-live-market"
import { isPiBrowser, isPiBrowserEnvironment, piPay } from "@/src/pi"
import { FinancialDisclaimer } from "@/components/financial-disclaimer"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { ArrowLeft, Info, AlertTriangle, CheckCircle2, ExternalLink } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

export function DepositView() {
  const { user, isDemoMode, isAuthenticated } = useAuth()
  const router = useRouter()
  const { toast } = useToast()
  const state = useBankingStore()
  const { market, telemetry, explorer } = useLiveMarket()

  const defaultPiWallet = state.wallets.find((w) => w.currency === "PI") || state.wallets[0]
  const [walletId, setWalletId] = useState<string>(defaultPiWallet?.id || "wallet_pi_001")
  const [amount, setAmount] = useState("")
  const [method, setMethod] = useState("pi_wallet")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [realDepositReceipt, setRealDepositReceipt] = useState<{ paymentId: string; txid?: string; amount: number } | null>(null)

  const selectedWallet = state.wallets.find((w) => w.id === walletId) || state.wallets[0]
  const selectedCurrency: Currency = selectedWallet?.currency || "PI"
  const numAmount = Number.parseFloat(amount) || 0
  const egpEquivalent = convertToEGP(numAmount, selectedCurrency)
  const tier = determineApprovalTier(egpEquivalent)
  const liveUsdPreview =
    selectedCurrency === "PI" && market?.piUsd != null && numAmount > 0
      ? numAmount * market.piUsd
      : null

  const killSwitchActive = Boolean(telemetry?.globalKillSwitch)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!Number.isFinite(numAmount) || numAmount <= 0 || killSwitchActive) return

    if (!isAuthenticated) {
      toast({
        title: "Pi Wallet Not Connected",
        description: "Sign in with Pi Network or enter Demo Mode first.",
        variant: "destructive",
      })
      router.push("/login")
      return
    }

    setIsSubmitting(true)
    try {
      // Real Mode: enforce real Pi SDK payment instead of fabricating local credit
      if (!isDemoMode) {
        if (method !== "pi_wallet") {
          toast({
            title: "Partner Fiat Rail Coming Soon",
            description: "In Real Mode, select Pi Network Wallet Bridge inside Pi Browser or switch to Demo Mode to preview fiat rails.",
            variant: "destructive",
          })
          return
        }
        if (!isPiBrowser() || !isPiBrowserEnvironment()) {
          toast({
            title: "Pi Browser Required",
            description: "Open TEOS BankChain inside the official Pi Browser app to sign a real Pi Wallet deposit.",
            variant: "destructive",
          })
          return
        }
        const paymentRes = await piPay(numAmount, `TEOS Deposit (${numAmount} Pi)`, {
          walletId: selectedWallet?.id,
          piUsername: user?.piUsername || "",
        })
        setRealDepositReceipt({
          paymentId: paymentRes.paymentId,
          txid: paymentRes.txid,
          amount: numAmount,
        })
        toast({
          title: "Real Pi Deposit Completed",
          description: `Verified Pi Blockchain TxID: ${paymentRes.txid || paymentRes.paymentId}`,
        })
        return
      }

      // Demo Mode simulation
      const rail = method === "pi_wallet" ? "pi_network" : method === "agent" ? "agent_network" : "bank_transfer"
      const txn = bankingStore.submitTransaction({
        walletId: selectedWallet?.id,
        type: "deposit",
        amount: numAmount,
        currency: selectedCurrency,
        description: `DEMO - ${method.replace("_", " ")} deposit`,
        rail,
        userId: user?.id,
        piUsername: user?.piUsername || "demo_user",
        userRole: user?.role,
      })

      toast({
        title: "DEMO - NOT REAL MONEY: Deposit Simulated",
        description:
          txn.status === "completed"
            ? `${numAmount.toLocaleString()} ${selectedCurrency} credited in Demo Mode.`
            : `Queued for ${txn.approvalTier.replace("_", " ")} demo review.`,
      })

      router.push("/transactions")
    } catch (err: unknown) {
      toast({
        title: "Deposit Failed",
        description: err instanceof Error ? err.message : "Could not submit deposit.",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AppShell>
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" className="min-h-12 min-w-12" onClick={() => router.back()}>
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight">Deposit Funds</h1>
                {isDemoMode ? (
                  <Badge className="bg-amber-400 text-[#0B1A3A] font-bold">DEMO - NOT REAL MONEY</Badge>
                ) : (
                  <Badge className="bg-emerald-600 text-white">REAL PI SDK DEPOSIT</Badge>
                )}
              </div>
              <p className="text-sm text-muted-foreground">
                {isDemoMode
                  ? "Simulated multi-currency deposit testing"
                  : "Sign real Pi Network Mainnet deposits directly via Pi SDK"}
              </p>
            </div>
          </div>
        </div>

        {killSwitchActive && (
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription className="text-xs font-medium">
              Emergency Maintenance Pause Active: {telemetry?.killSwitchReason || "Deposits temporarily paused by Founder."}
            </AlertDescription>
          </Alert>
        )}

        {realDepositReceipt && (
          <Card className="border-emerald-500/40 bg-emerald-500/10">
            <CardContent className="pt-5 space-y-2 text-xs">
              <p className="font-bold text-sm flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="w-4 h-4" />
                Verified Pi Mainnet Deposit ({realDepositReceipt.amount} π)
              </p>
              <p className="font-mono break-all">Payment ID: {realDepositReceipt.paymentId}</p>
              {realDepositReceipt.txid && (
                <a
                  href={`https://blockexplorer.minepi.com/tx/${realDepositReceipt.txid}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-[#593B8B] dark:text-amber-300 hover:underline"
                >
                  Verify on Pi Block Explorer <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Deposit Details</CardTitle>
            <CardDescription>
              {isDemoMode ? (
                <>
                  Demo wallet balance:{" "}
                  <span className="font-semibold text-foreground tabular-nums">
                    {selectedWallet?.balance.toLocaleString()} {selectedCurrency}
                  </span>
                </>
              ) : (
                <>
                  Live On-Chain Balance:{" "}
                  <span className="font-semibold text-foreground tabular-nums">
                    {explorer.balancePi !== null ? `${explorer.balancePi.toLocaleString()} π` : "No data yet - Connect Pi Wallet"}
                  </span>
                </>
              )}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="wallet">Destination Wallet</Label>
                <Select value={selectedWallet?.id || ""} onValueChange={setWalletId}>
                  <SelectTrigger id="wallet" className="min-h-12">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {state.wallets.map((w) => (
                      <SelectItem key={w.id} value={w.id}>
                        {w.name} ({w.currency})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="amount">Amount ({selectedCurrency})</Label>
                <Input
                  id="amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  placeholder="Enter deposit amount"
                  className="min-h-12"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="method">Funding Rail</Label>
                <Select value={method} onValueChange={setMethod}>
                  <SelectTrigger id="method" className="min-h-12">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pi_wallet">Pi Network Wallet Bridge (Real Pi SDK)</SelectItem>
                    <SelectItem value="bank_transfer">Bank Transfer (Demo / Partner KYC)</SelectItem>
                    <SelectItem value="agent">Cash via TEOS Agent (Demo / Partner KYC)</SelectItem>
                    <SelectItem value="card">Debit / Credit Card (Demo / Partner KYC)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {numAmount > 0 && (
                <Alert>
                  <Info className="h-4 w-4" />
                  <AlertDescription className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
                    <span>
                      {liveUsdPreview !== null ? (
                        <>
                          Live USD Value ({market?.piSource}):{" "}
                          <strong className="tabular-nums">${liveUsdPreview.toLocaleString(undefined, { maximumFractionDigits: 2 })}</strong>
                        </>
                      ) : (
                        <>
                          Reference EGP Value:{" "}
                          <strong className="tabular-nums">{Math.round(egpEquivalent).toLocaleString()} EGP</strong>
                        </>
                      )}
                    </span>
                    <Badge variant="outline" className="capitalize">
                      {tier.replace("_", " ")}
                    </Badge>
                  </AlertDescription>
                </Alert>
              )}

              <Button type="submit" className="w-full min-h-12 font-semibold" disabled={isSubmitting || numAmount <= 0 || killSwitchActive}>
                {isSubmitting
                  ? "Awaiting Pi Signature..."
                  : isDemoMode
                    ? `Simulate Demo Deposit ${numAmount > 0 ? `${numAmount.toLocaleString()} ${selectedCurrency}` : ""}`
                    : `Deposit ${numAmount > 0 ? `${numAmount.toLocaleString()} ${selectedCurrency}` : ""} via Pi SDK`}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Compliance Approval Thresholds</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs tabular-nums">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Instant Auto-Approved:</span>
              <span className="font-medium">0 – {APPROVAL_THRESHOLDS.tier_1.toLocaleString()} EGP</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Tier 1 (Operations):</span>
              <span className="font-medium">
                {APPROVAL_THRESHOLDS.tier_1.toLocaleString()} – {APPROVAL_THRESHOLDS.tier_2.toLocaleString()} EGP
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Tier 2 (Ops + Compliance):</span>
              <span className="font-medium">
                {APPROVAL_THRESHOLDS.tier_2.toLocaleString()} – {APPROVAL_THRESHOLDS.tier_3.toLocaleString()} EGP
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Tier 3 (Executive Sign-off):</span>
              <span className="font-medium">{APPROVAL_THRESHOLDS.tier_3.toLocaleString()}+ EGP</span>
            </div>
          </CardContent>
        </Card>

        <FinancialDisclaimer />
      </div>
    </AppShell>
  )
}
