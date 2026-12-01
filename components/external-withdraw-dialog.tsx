"use client"

import { useState } from "react"
import { useAuth } from "@/contexts/auth-context"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { ArrowUpRight, CheckCircle2, ExternalLink, AlertCircle } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface ExternalWithdrawResult {
  id: string
  asset: string
  amount: number
  fee: number
  netAmount: number
  destinationAddress: string
  network: string
  txHash: string
  explorerUrl: string
  mode: "real" | "demo"
  status: string
}

export function ExternalWithdrawButton({
  defaultAsset = "PI",
  availableBalance = 0,
  buttonLabel = "Withdraw to External Wallet",
  className = "",
}: {
  defaultAsset?: string
  availableBalance?: number
  buttonLabel?: string
  className?: string
}) {
  const { isAuthenticated, isDemoMode } = useAuth()
  const { toast } = useToast()
  const [open, setOpen] = useState(false)
  const [asset, setAsset] = useState(defaultAsset)
  const [network, setNetwork] = useState<"Pi Mainnet" | "Stellar" | "Ethereum" | "Solana">(
    defaultAsset === "ETH" || defaultAsset === "USDT" ? "Ethereum" : defaultAsset === "SOL" ? "Solana" : "Pi Mainnet",
  )
  const [destinationAddress, setDestinationAddress] = useState("")
  const [amount, setAmount] = useState("10")
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [receipt, setReceipt] = useState<ExternalWithdrawResult | null>(null)

  const parsedAmount = Number.parseFloat(amount) || 0
  const fee = asset === "PI" ? 0.01 : asset === "BTC" ? 0.0001 : asset === "ETH" ? 0.0005 : 1
  const netReceive = Math.max(0, Number((parsedAmount - fee).toFixed(6)))

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!isAuthenticated) {
      setError("No wallet connected — sign in with Pi Wallet or enter Demo Mode first.")
      return
    }
    setSubmitting(true)
    try {
      const res = await fetch("/api/wallet/withdraw", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          asset,
          network,
          amount: parsedAmount,
          destinationAddress,
          demoMode: isDemoMode,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error || "Withdrawal rejected")
      }
      setReceipt(data.withdrawal)
      toast({
        title: isDemoMode ? "DEMO Withdrawal Recorded (Not Real Money)" : "External Withdrawal Dispatched",
        description: `${data.withdrawal.netAmount} ${data.withdrawal.asset} sent to ${destinationAddress.slice(0, 10)}...`,
      })
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Withdrawal failed")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <Button
        type="button"
        variant="outline"
        className={`min-h-12 font-semibold border-[#593B8B]/40 text-[#593B8B] dark:text-[#c4a7f7] ${className}`}
        onClick={() => {
          setReceipt(null)
          setError(null)
          setOpen(true)
        }}
      >
        <ArrowUpRight className="w-4 h-4 mr-1.5" />
        {buttonLabel}
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              Withdraw to External Wallet
              {isDemoMode && <Badge className="bg-amber-400 text-[#0B1A3A] text-[10px]">DEMO - NOT REAL MONEY</Badge>}
            </DialogTitle>
            <DialogDescription>
              100% of your available balance is withdrawable anytime to external exchanges or self-custody wallets. Available:{" "}
              <span className="font-semibold text-foreground tabular-nums">
                {availableBalance.toLocaleString()} {asset}
              </span>
            </DialogDescription>
          </DialogHeader>

          {receipt ? (
            <div className="space-y-3 py-2 text-xs">
              <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 space-y-2">
                <p className="font-bold text-sm flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="w-4 h-4" />
                  {receipt.mode === "demo" ? "DEMO - NOT REAL MONEY Withdrawal" : receipt.status}
                </p>
                <p>
                  Net Amount: <strong className="tabular-nums">{receipt.netAmount} {receipt.asset}</strong> (Fee {receipt.fee} {receipt.asset})
                </p>
                <p className="font-mono break-all text-muted-foreground">To: {receipt.destinationAddress}</p>
                <p className="font-mono break-all text-[11px]">Tx Hash: {receipt.txHash}</p>
                <a
                  href={receipt.explorerUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-[#593B8B] dark:text-amber-300 hover:underline pt-1"
                >
                  Verify on {receipt.network} Explorer <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
              <Button className="w-full min-h-12" onClick={() => setOpen(false)}>
                Done
              </Button>
            </div>
          ) : (
            <form onSubmit={handleConfirm} className="space-y-3.5">
              {error && (
                <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-2.5 text-xs text-destructive flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs">Asset</Label>
                  <Select value={asset} onValueChange={setAsset}>
                    <SelectTrigger className="min-h-12">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {["PI", "USDT", "BTC", "ETH", "SOL", "XRP"].map((s) => (
                        <SelectItem key={s} value={s}>{s}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Destination Network</Label>
                  <Select
                    value={network}
                    onValueChange={(v) => setNetwork(v as "Pi Mainnet" | "Stellar" | "Ethereum" | "Solana")}
                  >
                    <SelectTrigger className="min-h-12">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Pi Mainnet">Pi Mainnet</SelectItem>
                      <SelectItem value="Stellar">Stellar</SelectItem>
                      <SelectItem value="Ethereum">Ethereum / ERC-20</SelectItem>
                      <SelectItem value="Solana">Solana</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1">
                <Label className="text-xs">External Wallet Address</Label>
                <Input
                  placeholder={network === "Ethereum" ? "0x..." : network === "Solana" ? "Solana address..." : "G... (56 chars)"}
                  value={destinationAddress}
                  onChange={(e) => setDestinationAddress(e.target.value)}
                  className="min-h-12 font-mono text-xs"
                  required
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs">Amount ({asset})</Label>
                <Input
                  type="number"
                  step="0.0001"
                  min="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="min-h-12 font-bold tabular-nums"
                  required
                />
              </div>

              <div className="rounded-lg bg-muted/40 border px-3 py-2.5 text-xs space-y-1 tabular-nums">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Network Fee</span>
                  <span className="font-mono">{fee} {asset}</span>
                </div>
                <div className="flex justify-between font-bold">
                  <span>Estimated Net Received</span>
                  <span className="text-emerald-600 dark:text-emerald-400">{netReceive} {asset}</span>
                </div>
              </div>

              <Button
                type="submit"
                disabled={submitting}
                className="w-full min-h-12 bg-[#593B8B] hover:bg-[#492e75] text-white font-bold"
              >
                {submitting ? "Dispatching..." : "Confirm Withdraw"}
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
