"use client"

import type React from "react"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/contexts/auth-context"
import { AppShell } from "@/components/app-shell"
import { bankingStore, convertToEGP, useBankingStore } from "@/lib/banking-store"
import type { Currency } from "@/lib/wallet"
import { determineApprovalTier } from "@/lib/wallet-types"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { ArrowLeft, AlertTriangle, Info } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

export function WithdrawView() {
  const { user } = useAuth()
  const router = useRouter()
  const { toast } = useToast()
  const state = useBankingStore()

  const [walletId, setWalletId] = useState<string>(state.wallets[0]?.id || "wallet_egp_001")
  const [amount, setAmount] = useState("")
  const [method, setMethod] = useState("bank_transfer")
  const [accountNumber, setAccountNumber] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  const selectedWallet = state.wallets.find((w) => w.id === walletId) || state.wallets[0]
  const selectedCurrency: Currency = selectedWallet?.currency || "EGP"
  const numAmount = Number.parseFloat(amount) || 0
  const egpEquivalent = convertToEGP(numAmount, selectedCurrency)
  const tier = determineApprovalTier(egpEquivalent)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!Number.isFinite(numAmount) || numAmount <= 0 || !accountNumber.trim()) return

    setIsSubmitting(true)
    try {
      const rail = method === "pi_wallet" ? "pi_network" : method === "agent" ? "agent_network" : "bank_transfer"
      const txn = bankingStore.submitTransaction({
        walletId: selectedWallet?.id,
        type: "withdrawal",
        amount: numAmount,
        currency: selectedCurrency,
        description: `${method.replace("_", " ")} withdrawal to ${accountNumber.trim()}`,
        counterparty: accountNumber.trim(),
        rail,
        userId: user?.id,
        piUsername: user?.piUsername || "pioneer",
        userRole: user?.role,
      })

      toast({
        title: txn.status === "completed" ? "Withdrawal Processed" : "Withdrawal Queued for Approval",
        description:
          txn.status === "completed"
            ? `${numAmount.toLocaleString()} ${selectedCurrency} dispatched.`
            : `Reserved pending ${txn.approvalTier.replace("_", " ")} sign-off.`,
      })

      router.push("/transactions")
    } catch (err: any) {
      toast({
        title: "Withdrawal Failed",
        description: err.message || "Could not submit withdrawal.",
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
            <h1 className="text-2xl font-bold tracking-tight">Withdraw Funds</h1>
            <p className="text-sm text-muted-foreground">Dispatch funds to an external IBAN, cash agent, or Pi wallet</p>
          </div>
        </div>

        <Alert className="border-primary/40 bg-primary/5">
          <AlertTriangle className="h-4 w-4 text-primary" />
          <AlertDescription className="text-xs">
            Withdrawals above threshold reserve funds immediately and enter Tier 1–3 compliance approval.
          </AlertDescription>
        </Alert>

        <Card>
          <CardHeader>
            <CardTitle>Withdrawal Details</CardTitle>
            <CardDescription>
              Available to withdraw:{" "}
              <span className="font-semibold text-foreground tabular-nums">
                {selectedWallet?.availableBalance.toLocaleString()} {selectedCurrency}
              </span>
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="wallet">Source Wallet</Label>
                <Select value={selectedWallet?.id || ""} onValueChange={setWalletId}>
                  <SelectTrigger id="wallet">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {state.wallets.map((w) => (
                      <SelectItem key={w.id} value={w.id}>
                        {w.name} ({w.currency} · {w.availableBalance.toLocaleString()} avail.)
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
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="method">Settlement Rail</Label>
                <Select value={method} onValueChange={setMethod}>
                  <SelectTrigger id="method">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="bank_transfer">Bank Transfer (CBE / IBAN)</SelectItem>
                    <SelectItem value="agent">Cash Pick-up via Agent</SelectItem>
                    <SelectItem value="pi_wallet">Pi Wallet Bridge</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="account">
                  {method === "pi_wallet" ? "Destination Pi Wallet Address" : "Account Number / IBAN"}
                </Label>
                <Input
                  id="account"
                  placeholder={method === "pi_wallet" ? "G..." : "EG38 0019 ..."}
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
                      EGP Equivalent:{" "}
                      <strong className="tabular-nums">{Math.round(egpEquivalent).toLocaleString()} EGP</strong>
                    </span>
                    <Badge variant="outline" className="capitalize">
                      {tier.replace("_", " ")}
                    </Badge>
                  </AlertDescription>
                </Alert>
              )}

              <Button type="submit" className="w-full" disabled={isSubmitting || numAmount <= 0 || !accountNumber.trim()}>
                {isSubmitting ? "Processing..." : "Submit Withdrawal"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  )
}
