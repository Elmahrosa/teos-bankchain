"use client"

import type React from "react"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/contexts/auth-context"
import { AppShell } from "@/components/app-shell"
import { bankingStore, convertToEGP, useBankingStore } from "@/lib/banking-store"
import type { Currency } from "@/lib/wallet"
import { determineApprovalTier } from "@/lib/wallet-types"
import { useLiveMarket } from "@/hooks/use-live-market"
import { ExternalWithdrawButton } from "@/components/external-withdraw-dialog"
import { FinancialDisclaimer } from "@/components/financial-disclaimer"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { ArrowLeft, AlertTriangle, Info, CheckCircle2, ExternalLink } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

export function WithdrawView() {
  const { user, isDemoMode, isAuthenticated } = useAuth()
  const router = useRouter()
  const { toast } = useToast()
  const state = useBankingStore()
  const { market, telemetry, explorer } = useLiveMarket()

  const defaultPiWallet = state.wallets.find((w) => w.currency === "PI") || state.wallets[0]
  const [walletId, setWalletId] = useState<string>(defaultPiWallet?.id || "wallet_pi_001")
  const [amount, setAmount] = useState("")
  const [method, setMethod] = useState("pi_wallet")
  const [accountNumber, setAccountNumber] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [serverReceipt, setServerReceipt] = useState<{ txHash: string; explorerUrl: string; netAmount: number } | null>(null)

  const selectedWallet = state.wallets.find((w) => w.id === walletId) || state.wallets[0]
  const selectedCurrency: Currency = selectedWallet?.currency || "PI"
  const numAmount = Number.parseFloat(amount) || 0
  const egpEquivalent = convertToEGP(numAmount, selectedCurrency)
  const tier = determineApprovalTier(egpEquivalent)
  const killSwitchActive = Boolean(telemetry?.globalKillSwitch)

  const realPiBal = explorer.balancePi ?? 0
  const displayAvailable = isDemoMode ? selectedWallet?.availableBalance ?? 0 : selectedCurrency === "PI" ? realPiBal : 0

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!Number.isFinite(numAmount) || numAmount <= 0 || !accountNumber.trim() || killSwitchActive) return

    if (!isAuthenticated) {
      toast({
        title: "Connect Pi Wallet First",
        description: "Authenticate via Pi Network or Demo Mode to initiate withdrawals.",
        variant: "destructive",
      })
      router.push("/login")
      return
    }

    setIsSubmitting(true)
    try {
      if (method === "pi_wallet") {
        const res = await fetch("/api/wallet/withdraw", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            asset: selectedCurrency === "PI" ? "PI" : selectedCurrency,
            network: "Pi Mainnet",
            amount: numAmount,
            destinationAddress: accountNumber.trim(),
            demoMode: isDemoMode,
          }),
        })
        const data = await res.json()
        if (!res.ok) throw new Error(data.error || "External withdrawal rejected")
        setServerReceipt({
          txHash: data.withdrawal.txHash,
          explorerUrl: data.withdrawal.explorerUrl,
          netAmount: data.withdrawal.netAmount,
        })
        toast({
          title: isDemoMode ? "DEMO - NOT REAL MONEY: Withdrawal Logged" : "External Withdrawal Submitted",
          description: `${data.withdrawal.netAmount} ${data.withdrawal.asset} -> ${accountNumber.trim().slice(0, 10)}...`,
        })
        return
      }

      if (!isDemoMode) {
        toast({
          title: "Partner Fiat Settlement Pending KYC",
          description: "Use External Wallet / Pi Wallet Bridge for instant 100% self-custody withdrawals.",
          variant: "destructive",
        })
        return
      }

      const rail = method === "agent" ? "agent_network" : "bank_transfer"
      const txn = bankingStore.submitTransaction({
        walletId: selectedWallet?.id,
        type: "withdrawal",
        amount: numAmount,
        currency: selectedCurrency,
        description: `DEMO - ${method.replace("_", " ")} withdrawal to ${accountNumber.trim()}`,
        counterparty: accountNumber.trim(),
        rail,
        userId: user?.id,
        piUsername: user?.piUsername || "demo_user",
        userRole: user?.role,
      })

      toast({
        title: "DEMO - NOT REAL MONEY: Withdrawal Simulated",
        description:
          txn.status === "completed"
            ? `${numAmount.toLocaleString()} ${selectedCurrency} dispatched in Demo Mode.`
            : `Reserved pending ${txn.approvalTier.replace("_", " ")} demo review.`,
      })

      router.push("/transactions")
    } catch (err: unknown) {
      toast({
        title: "Withdrawal Failed",
        description: err instanceof Error ? err.message : "Could not submit withdrawal.",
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
                <h1 className="text-2xl font-bold tracking-tight">Withdraw Funds</h1>
                {isDemoMode ? (
                  <Badge className="bg-amber-400 text-[#0B1A3A] font-bold">DEMO - NOT REAL MONEY</Badge>
                ) : (
                  <Badge className="bg-emerald-600 text-white">100% WITHDRAWABLE</Badge>
                )}
              </div>
              <p className="text-sm text-muted-foreground">Dispatch funds anytime to external Pi, Stellar, ETH, or SOL wallets</p>
            </div>
          </div>
          <ExternalWithdrawButton defaultAsset="PI" availableBalance={displayAvailable} buttonLabel="Quick External Withdraw" />
        </div>

        {killSwitchActive && (
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription className="text-xs font-medium">
              Emergency Maintenance Pause Active: {telemetry?.killSwitchReason || "Withdrawals paused by Founder."}
            </AlertDescription>
          </Alert>
        )}

        {serverReceipt && (
          <Card className="border-emerald-500/40 bg-emerald-500/10">
            <CardContent className="pt-5 space-y-2 text-xs">
              <p className="font-bold text-sm flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="w-4 h-4" />
                {isDemoMode ? "DEMO Withdrawal Recorded" : "External Withdrawal Submitted"} ({serverReceipt.netAmount} net)
              </p>
              <p className="font-mono break-all">Tx Hash: {serverReceipt.txHash}</p>
              <a
                href={serverReceipt.explorerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-[#593B8B] dark:text-amber-300 hover:underline"
              >
                Verify on Blockchain Explorer <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </CardContent>
          </Card>
        )}

        <Alert className="border-primary/40 bg-primary/5">
          <AlertTriangle className="h-4 w-4 text-primary" />
          <AlertDescription className="text-xs">
            Self-custody Pi/Stellar G... addresses are validated against mainnet encoding. 100% of available balances can be withdrawn anytime.
          </AlertDescription>
        </Alert>

        <Card>
          <CardHeader>
            <CardTitle>Withdrawal Details</CardTitle>
            <CardDescription>
              Available to withdraw:{" "}
              <span className="font-semibold text-foreground tabular-nums">
                {displayAvailable.toLocaleString()} {selectedCurrency}
              </span>
              {selectedCurrency === "PI" && market?.piUsd != null && (
                <span className="ml-2 text-xs">
                  (~${(displayAvailable * market.piUsd).toLocaleString(undefined, { maximumFractionDigits: 2 })} USD)
                </span>
              )}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="wallet">Source Wallet</Label>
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
                  placeholder="Enter withdrawal amount"
                  className="min-h-12"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="method">Settlement Rail</Label>
                <Select value={method} onValueChange={setMethod}>
                  <SelectTrigger id="method" className="min-h-12">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pi_wallet">Pi Wallet Bridge (G... Public Address)</SelectItem>
                    <SelectItem value="bank_transfer">Bank Transfer (Demo / Partner KYC)</SelectItem>
                    <SelectItem value="agent">Cash Pick-up via Agent (Demo / Partner KYC)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="account">
                  {method === "pi_wallet" ? "Destination Pi Wallet Public Address (56 chars starting with G)" : "Account Number / IBAN"}
                </Label>
                <Input
                  id="account"
                  placeholder={method === "pi_wallet" ? "G..." : "EG38 0019 ..."}
                  className="min-h-12 font-mono text-xs"
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value)}
                  required
                />
              </div>

              {numAmount > 0 && (
                <Alert>
                  <Info className="h-4 w-4" />
                  <AlertDescription className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
                    <span>
                      Reference Equivalent:{" "}
                      <strong className="tabular-nums">{Math.round(egpEquivalent).toLocaleString()} EGP</strong>
                    </span>
                    <Badge variant="outline" className="capitalize">
                      {tier.replace("_", " ")}
                    </Badge>
                  </AlertDescription>
                </Alert>
              )}

              <Button
                type="submit"
                className="w-full min-h-12 font-semibold"
                disabled={isSubmitting || numAmount <= 0 || !accountNumber.trim() || killSwitchActive}
              >
                {isSubmitting ? "Processing..." : "Submit Withdrawal"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <FinancialDisclaimer />
      </div>
    </AppShell>
  )
}
