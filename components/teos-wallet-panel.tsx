"use client"

import { useCallback, useEffect, useState } from "react"
import { useAuth } from "@/contexts/auth-context"
import { useBankingStore } from "@/lib/banking-store"
import {
  TEOS_MINT,
  TEOS_SOLSCAN_URL,
  getSolscanAccountUrl,
  isValidSolanaAddress,
} from "@/lib/teos-contract"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { ArrowUpRight, Check, Coins, Copy, ExternalLink, PlusCircle, RefreshCw, Wallet } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface TeosWithdrawalRow {
  id: string
  solanaWallet: string
  amountTeos: number
  feeSol: number
  txHash: string
  explorerUrl: string
  status: string
  createdAt: string
}

export function TeosWalletPanel() {
  const { isDemoMode, isAuthenticated } = useAuth()
  const state = useBankingStore()
  const { toast } = useToast()

  const [solanaWallet, setSolanaWallet] = useState("")
  const [onChainBalance, setOnChainBalance] = useState<number | null>(null)
  const [onChainError, setOnChainError] = useState<string | null>(null)
  const [ipoBalance, setIpoBalance] = useState(0)
  const [stakedTeos, setStakedTeos] = useState(0)
  const [withdrawals, setWithdrawals] = useState<TeosWithdrawalRow[]>([])
  const [loading, setLoading] = useState(false)

  const [withdrawOpen, setWithdrawOpen] = useState(false)
  const [withdrawTo, setWithdrawTo] = useState("")
  const [withdrawAmount, setWithdrawAmount] = useState("")
  const [withdrawing, setWithdrawing] = useState(false)

  const [addWalletOpen, setAddWalletOpen] = useState(false)
  const [copiedMint, setCopiedMint] = useState(false)

  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = window.localStorage.getItem("teos_solana_wallet") || ""
      if (saved) {
        setSolanaWallet(saved)
        setWithdrawTo(saved)
      }
    }
  }, [])

  const refreshTeosBalances = useCallback(async (walletOverride?: string) => {
    const targetWallet = (walletOverride ?? solanaWallet).trim()
    if (targetWallet && typeof window !== "undefined") {
      window.localStorage.setItem("teos_solana_wallet", targetWallet)
    }
    setLoading(true)
    try {
      const qs = targetWallet ? `?wallet=${encodeURIComponent(targetWallet)}` : ""
      const [cRes, wRes] = await Promise.all([
        fetch(`/api/teos/contract${qs}`, { cache: "no-store" }),
        fetch("/api/teos/withdraw", { cache: "no-store" }),
      ])
      if (cRes.ok) {
        const cJson = await cRes.json()
        setIpoBalance(Number(cJson.userDbBalances?.ipoBalance || 0))
        setStakedTeos(Number(cJson.userDbBalances?.stakedTeos || 0))
        if (targetWallet) {
          const uw = cJson.userWalletBalance
          if (uw?.available) {
            setOnChainBalance(typeof uw.balance === "number" ? uw.balance : 0)
            setOnChainError(null)
          } else {
            setOnChainBalance(null)
            setOnChainError(uw?.error || "Solana RPC Unavailable")
          }
        } else {
          setOnChainBalance(null)
          setOnChainError(null)
        }
      }
      if (wRes.ok) {
        const wJson = await wRes.json()
        if (Array.isArray(wJson.withdrawals)) setWithdrawals(wJson.withdrawals)
      }
    } catch {
      setOnChainError("Solana RPC Unavailable")
    } finally {
      setLoading(false)
    }
  }, [solanaWallet])

  useEffect(() => {
    void refreshTeosBalances()
  }, [refreshTeosBalances])

  const demoTeos = state.v3.ipoState.userTeosCoins
  const displayOnChain = isDemoMode ? 0 : onChainBalance ?? 0
  const displayIpo = isDemoMode ? demoTeos : ipoBalance
  const totalTeos = displayOnChain + displayIpo

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isDemoMode) {
      toast({
        title: "DEMO - NOT REAL MONEY",
        description: "Demo Mode never dispatches Solana SPL transfers. Connect real Pi Auth to withdraw real $TEOS.",
      })
      setWithdrawOpen(false)
      return
    }
    if (!isValidSolanaAddress(withdrawTo)) {
      toast({ title: "Invalid Solana Address", description: "Enter a valid Solana Mainnet wallet.", variant: "destructive" })
      return
    }
    const amt = Number.parseFloat(withdrawAmount)
    if (!Number.isFinite(amt) || amt <= 0) {
      toast({ title: "Invalid Amount", description: "Enter a positive TEOS amount.", variant: "destructive" })
      return
    }

    setWithdrawing(true)
    try {
      const res = await fetch("/api/teos/withdraw", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ solanaWallet: withdrawTo.trim(), amountTeos: amt }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || "SPL withdrawal failed")
      toast({
        title: "$TEOS Sent on Solana Mainnet!",
        description: `${amt.toLocaleString()} TEOS -> ${withdrawTo.slice(0, 8)}… (Tx: ${data.withdrawal?.txHash})`,
      })
      setWithdrawAmount("")
      setWithdrawOpen(false)
      await refreshTeosBalances(withdrawTo.trim())
    } catch (err: unknown) {
      toast({
        title: "TEOS Withdrawal Failed",
        description: err instanceof Error ? err.message : "Failed",
        variant: "destructive",
      })
    } finally {
      setWithdrawing(false)
    }
  }

  return (
    <>
      <Card className="border-amber-500/35 bg-gradient-to-br from-amber-500/5 via-background to-accent/5">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <Coins className="w-5 h-5 text-amber-500" />
                $TEOS Token Wallet (Solana Mainnet SPL)
              </CardTitle>
              <CardDescription className="text-xs">
                Contract:{" "}
                <a href={TEOS_SOLSCAN_URL} target="_blank" rel="noopener noreferrer" className="font-mono underline">
                  {TEOS_MINT}
                </a>
              </CardDescription>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="button" size="sm" variant="outline" className="min-h-12" onClick={() => setAddWalletOpen(true)}>
                <PlusCircle className="w-4 h-4 mr-1.5" /> Add TEOS to Wallet
              </Button>
              <Button
                type="button"
                size="sm"
                className="min-h-12 bg-primary hover:bg-primary/90 text-primary-foreground"
                onClick={() => setWithdrawOpen(true)}
                disabled={!isAuthenticated}
              >
                <ArrowUpRight className="w-4 h-4 mr-1.5" /> Withdraw TEOS to External Wallet
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {isDemoMode && (
            <Badge className="bg-amber-400 text-[#0B1A3A] font-bold">
              DEMO - NOT REAL MONEY — No real $TEOS will be sent
            </Badge>
          )}

          <div className="flex flex-wrap gap-2 items-end">
            <div className="flex-1 min-w-[220px]">
              <Label className="text-xs">Your Solana Wallet Address (Phantom / Solflare / Trust Wallet)</Label>
              <Input
                className="min-h-12 font-mono text-xs mt-1"
                placeholder="Paste Solana Base58 address to query live on-chain $TEOS balance"
                value={solanaWallet}
                onChange={(e) => setSolanaWallet(e.target.value)}
              />
            </div>
            <Button
              type="button"
              variant="outline"
              className="min-h-12"
              disabled={loading}
              onClick={() => void refreshTeosBalances()}
            >
              <RefreshCw className={`w-4 h-4 mr-1.5 ${loading ? "animate-spin" : ""}`} />
              Check On-Chain $TEOS
            </Button>
          </div>

          {onChainError && (
            <p className="text-xs text-destructive font-medium">{onChainError}</p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
            <div className="rounded-lg border p-3 bg-background">
              <p className="text-muted-foreground">On-Chain Solana $TEOS</p>
              <p className="text-xl font-bold tabular-nums mt-0.5">
                {isDemoMode ? "0 (Demo)" : onChainBalance !== null ? `${onChainBalance.toLocaleString()} TEOS` : solanaWallet ? "Unavailable" : "0 TEOS"}
              </p>
              {solanaWallet && isValidSolanaAddress(solanaWallet) && (
                <a
                  href={getSolscanAccountUrl(solanaWallet)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[11px] underline inline-flex items-center gap-0.5 mt-1"
                >
                  View Wallet on Solscan <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
            <div className="rounded-lg border p-3 bg-background">
              <p className="text-muted-foreground">IPO DB Balance</p>
              <p className="text-xl font-bold tabular-nums mt-0.5">{displayIpo.toLocaleString()} TEOS</p>
              <p className="text-[11px] text-muted-foreground mt-1">Withdrawable to Solana SPL</p>
            </div>
            <div className="rounded-lg border p-3 bg-background">
              <p className="text-muted-foreground">Active Staked $TEOS</p>
              <p className="text-xl font-bold tabular-nums mt-0.5">
                {(isDemoMode ? state.v3.ipoState.stakedTeosCoins : stakedTeos).toLocaleString()} TEOS
              </p>
              <p className="text-[11px] text-muted-foreground mt-1">Locked in Yield Vault</p>
            </div>
            <div className="rounded-lg border p-3 bg-emerald-500/10 border-emerald-500/30">
              <p className="text-muted-foreground">Total Liquid $TEOS</p>
              <p className="text-xl font-bold tabular-nums text-emerald-700 dark:text-emerald-300 mt-0.5">
                {totalTeos.toLocaleString()} TEOS
              </p>
              <p className="text-[11px] text-muted-foreground mt-1">On-chain + IPO Balance</p>
            </div>
          </div>

          {!isDemoMode && withdrawals.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-muted-foreground">Recent $TEOS Solana Withdrawals</p>
              {withdrawals.slice(0, 4).map((w) => (
                <div key={w.id} className="rounded-lg border p-2.5 text-xs flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold">
                      {w.amountTeos.toLocaleString()} TEOS -&gt; {w.solanaWallet.slice(0, 6)}…{w.solanaWallet.slice(-4)}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      Fee: {w.feeSol} SOL · {new Date(w.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <a
                    href={w.explorerUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-mono text-accent dark:text-amber-300 underline"
                  >
                    Solscan Tx <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Withdraw TEOS Modal */}
      <Dialog open={withdrawOpen} onOpenChange={setWithdrawOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Withdraw $TEOS to External Solana Wallet</DialogTitle>
            <DialogDescription>
              Sends real SPL $TEOS from TEOS Treasury to Phantom, Solflare, or any Solana Mainnet wallet.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleWithdraw} className="space-y-3">
            <div>
              <Label className="text-xs">Destination Solana Wallet Address</Label>
              <Input
                className="min-h-12 font-mono text-xs mt-1"
                placeholder="Solana Base58 address"
                value={withdrawTo}
                onChange={(e) => setWithdrawTo(e.target.value)}
                required
              />
            </div>
            <div>
              <Label className="text-xs">Amount ($TEOS) — Available IPO Balance: {displayIpo.toLocaleString()} TEOS</Label>
              <Input
                type="number"
                step="any"
                min="0.0001"
                className="min-h-12 font-bold mt-1"
                value={withdrawAmount}
                onChange={(e) => setWithdrawAmount(e.target.value)}
                required
              />
            </div>
            <div className="rounded-lg border bg-muted/40 p-3 text-xs flex justify-between">
              <span>Estimated Solana Network Fee</span>
              <strong>~0.000005 SOL (Covered by Treasury ATA)</strong>
            </div>
            <Button type="submit" disabled={withdrawing} className="w-full min-h-12 bg-primary text-primary-foreground">
              {withdrawing ? "Broadcasting Solana SPL Transfer..." : "Confirm & Send $TEOS on Solana"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add TEOS to Wallet Tutorial Modal */}
      <Dialog open={addWalletOpen} onOpenChange={setAddWalletOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Wallet className="w-5 h-5 text-accent" />
              Add Official $TEOS to Phantom or Solflare
            </DialogTitle>
            <DialogDescription>
              Import the verified Solana Mainnet SPL mint address into your wallet. Never accept any different contract address.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 text-xs">
            <div className="rounded-lg border bg-muted/40 p-3 space-y-2">
              <p className="text-muted-foreground font-medium">Official $TEOS SPL Mint Address:</p>
              <code className="block font-mono font-bold break-all text-foreground">{TEOS_MINT}</code>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="w-full min-h-12"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(TEOS_MINT)
                    setCopiedMint(true)
                    setTimeout(() => setCopiedMint(false), 1800)
                  } catch {
                    // ignore
                  }
                }}
              >
                {copiedMint ? <Check className="w-4 h-4 mr-1.5 text-emerald-600" /> : <Copy className="w-4 h-4 mr-1.5" />}
                {copiedMint ? "Mint Address Copied!" : "Copy Mint Address"}
              </Button>
            </div>
            <ol className="list-decimal list-inside space-y-1.5 text-muted-foreground leading-relaxed">
              <li>Open <strong>Phantom</strong> or <strong>Solflare</strong> on Solana Mainnet.</li>
              <li>Go to <strong>Manage Token List</strong> (or Add Custom Token).</li>
              <li>Paste mint address <code className="font-mono text-foreground">{TEOS_MINT}</code>.</li>
              <li>Confirm <strong>TEOS</strong> token metadata &amp; decimals loaded from Solana on-chain, then enable visibility.</li>
            </ol>
            <Button type="button" variant="outline" className="w-full min-h-12" asChild>
              <a href={TEOS_SOLSCAN_URL} target="_blank" rel="noopener noreferrer">
                Verify Contract on Solscan <ExternalLink className="w-4 h-4 ml-1.5" />
              </a>
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
