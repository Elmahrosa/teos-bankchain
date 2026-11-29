"use client"

import type React from "react"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/contexts/auth-context"
import { AppShell } from "@/components/app-shell"
import { bankingStore, convertToEGP, useBankingStore } from "@/lib/banking-store"
import type { Currency } from "@/lib/wallet"
import { determineApprovalTier, APPROVAL_THRESHOLDS } from "@/lib/wallet-types"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { ArrowLeft, Info } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

export function DepositView() {
  const { user } = useAuth()
  const router = useRouter()
  const { toast } = useToast()
  const state = useBankingStore()

  const [walletId, setWalletId] = useState<string>(state.wallets[0]?.id || "wallet_egp_001")
  const [amount, setAmount] = useState("")
  const [method, setMethod] = useState("bank_transfer")
  const [isSubmitting, setIsSubmitting] = useState(false)

  const selectedWallet = state.wallets.find((w) => w.id === walletId) || state.wallets[0]
  const selectedCurrency: Currency = selectedWallet?.currency || "EGP"
  const numAmount = Number.parseFloat(amount) || 0
  const egpEquivalent = convertToEGP(numAmount, selectedCurrency)
  const tier = determineApprovalTier(egpEquivalent)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!Number.isFinite(numAmount) || numAmount <= 0) return

    setIsSubmitting(true)
    try {
      const rail = method === "pi_wallet" ? "pi_network" : method === "agent" ? "agent_network" : "bank_transfer"
      const txn = bankingStore.submitTransaction({
        walletId: selectedWallet?.id,
        type: "deposit",
        amount: numAmount,
        currency: selectedCurrency,
        description: `${method.replace("_", " ")} deposit`,
        rail,
        userId: user?.id,
        piUsername: user?.piUsername || "pioneer",
        userRole: user?.role,
      })

      toast({
        title: txn.status === "completed" ? "Deposit Credited" : "Deposit Queued for Approval",
        description:
          txn.status === "completed"
            ? `${numAmount.toLocaleString()} ${selectedCurrency} added to ${selectedWallet?.name}.`
            : `Requires ${txn.approvalTier.replace("_", " ")} compliance approval.`,
      })

      router.push("/transactions")
    } catch (err: any) {
      toast({
        title: "Deposit Failed",
        description: err.message || "Could not submit deposit.",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AppShell>
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => router.back()}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Deposit Funds</h1>
            <p className="text-sm text-muted-foreground">Credit your TEOS BankChain wallet via bank, card, agent, or Pi</p>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Deposit Details</CardTitle>
            <CardDescription>
              Selected wallet balance:{" "}
              <span className="font-semibold text-foreground tabular-nums">
                {selectedWallet?.balance.toLocaleString()} {selectedCurrency}
              </span>
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="wallet">Destination Wallet</Label>
                <Select value={selectedWallet?.id || ""} onValueChange={setWalletId}>
                  <SelectTrigger id="wallet">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {state.wallets.map((w) => (
                      <SelectItem key={w.id} value={w.id}>
                        {w.name} ({w.currency} · {w.balance.toLocaleString()})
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
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="method">Funding Rail</Label>
                <Select value={method} onValueChange={setMethod}>
                  <SelectTrigger id="method">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="bank_transfer">Bank Transfer (InstaPay / NBE)</SelectItem>
                    <SelectItem value="agent">Cash via TEOS Agent</SelectItem>
                    <SelectItem value="card">Debit / Credit Card</SelectItem>
                    <SelectItem value="pi_wallet">Pi Network Wallet Bridge</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {numAmount > 0 && (
                <Alert>
                  <Info className="h-4 w-4" />
                  <AlertDescription className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
                    <span>
                      EGP Equivalent:{" "}
                      <strong className="tabular-nums">{Math.round(egpEquivalent).toLocaleString()} EGP</strong>
                    </span>
                    <Badge variant="outline" className="capitalize">
                      {tier.replace("_", " ")}
                    </Badge>
                  </AlertDescription>
                </Alert>
              )}

              <Button type="submit" className="w-full" disabled={isSubmitting || numAmount <= 0}>
                {isSubmitting ? "Processing..." : `Deposit ${numAmount > 0 ? `${numAmount.toLocaleString()} ${selectedCurrency}` : ""}`}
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
      </div>
    </AppShell>
  )
}
