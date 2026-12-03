"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { TeosPageShell } from "@/components/teos-page-shell"
import { useAuth } from "@/contexts/auth-context"
import { bankingStore, useBankingStore, type MultiCryptoWalletItem } from "@/lib/banking-store"
import { useLiveMarket } from "@/hooks/use-live-market"
import { FinancialDisclaimer } from "@/components/financial-disclaimer"
import { ExternalWithdrawButton } from "@/components/external-withdraw-dialog"
import { TeosContractBadge } from "@/components/teos-contract-badge"
import { TeosWalletPanel } from "@/components/teos-wallet-panel"
import { QrSvg } from "@/components/confetti-celebration"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Wallet, Send, QrCode, ArrowLeftRight, Plus, RefreshCw } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

const EXTRA_COINS = [
  { symbol: "SOL", name: "Solana", network: "Solana Mainnet" },
  { symbol: "XRP", name: "Ripple XRP", network: "XRPL Ledger" },
  { symbol: "TON", name: "Toncoin", network: "TON Network" },
]

export function MultiCryptoWalletView() {
  const router = useRouter()
  const { isAuthenticated, isDemoMode, user, enterDemoMode } = useAuth()
  const state = useBankingStore()
  const { toast } = useToast()
  const { market, explorer, retryMarket } = useLiveMarket()

  const [sendCoin, setSendCoin] = useState<MultiCryptoWalletItem | null>(null)
  const [receiveCoin, setReceiveCoin] = useState<MultiCryptoWalletItem | null>(null)
  const [addModalOpen, setAddModalOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [recipient, setRecipient] = useState("@cairo_pioneer")
  const [amount, setAmount] = useState("1")

  const piUsd = market?.piUsd ?? null

  const enrichedCoins = state.v3.multiCoins.map((c) => {
    const liveQuote = market?.crypto.find((q) => q.symbol === c.symbol)
    const liveUsdPrice = liveQuote?.usdPrice ?? null
    const livePiPrice = liveQuote?.piPrice ?? (c.symbol === "PI" && piUsd ? 1 : null)
    const displayBalance = !isAuthenticated
      ? 0
      : isDemoMode
        ? c.balance
        : c.symbol === "PI"
          ? explorer.balancePi ?? 0
          : 0
    const address =
      c.symbol === "PI" && !isDemoMode && user?.piWalletAddress
        ? user.piWalletAddress
        : c.address

    return {
      ...c,
      balance: displayBalance,
      address,
      liveUsdPrice,
      livePiPrice,
      change24hPct: liveQuote?.change24hPct ?? null,
      source: liveQuote?.source || "Market Oracle",
    }
  })

  const totalUsdValue = enrichedCoins.reduce(
    (sum, c) => sum + (c.liveUsdPrice !== null ? c.balance * c.liveUsdPrice : 0),
    0,
  )
  const totalPiValue =
    piUsd && piUsd > 0 ? totalUsdValue / piUsd : isDemoMode ? state.v3.multiCoins.reduce((s, c) => s + c.balance * c.priceInPi, 0) : explorer.balancePi ?? 0

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault()
    if (!sendCoin) return
    if (!isDemoMode) {
      toast({
        title: "Pi Wallet Signature Required",
        description: "Real Mainnet multi-chain withdrawals use External Withdraw with on-chain destination verification.",
      })
      setSendCoin(null)
      return
    }
    try {
      const amt = Number.parseFloat(amount)
      bankingStore.transferMultiCoin(sendCoin.symbol, amt, recipient)
      toast({ title: `DEMO: Sent ${amt} ${sendCoin.symbol}`, description: `Delivered to ${recipient}` })
      setSendCoin(null)
    } catch (err: unknown) {
      toast({
        title: "Transfer Failed",
        description: err instanceof Error ? err.message : "Transfer error",
        variant: "destructive",
      })
    }
  }

  return (
    <TeosPageShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
                <Wallet className="w-6 h-6 text-accent" />
                TEOS Multi-Coin Crypto Wallet
              </h1>
              {isDemoMode ? (
                <Badge className="bg-amber-400 text-[#0B1A3A] font-bold">DEMO - NOT REAL MONEY</Badge>
              ) : (
                <Badge className="bg-emerald-600 text-white">
                  {market?.piSource ? `Live ${market.piSource} (${market.mode || "Server"})` : "Dual-Mode Market Oracle"}
                </Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              {!isAuthenticated
                ? "No data yet - Connect Pi Wallet to inspect real balances."
                : `Total Valued Portfolio: ${totalPiValue.toFixed(2)} π ($${totalUsdValue.toLocaleString(undefined, { maximumFractionDigits: 2 })} USD) · Source: ${
                    market?.pi?.source || market?.piSource || "Offline"
                  } | Updated: ${
                    market?.updatedAt
                      ? new Date(market.updatedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false })
                      : "--:--:--"
                  } | Mode: ${market?.mode || "Server"}`}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-12" onClick={retryMarket}>
              <RefreshCw className="w-4 h-4 mr-1.5" /> Retry Rates
            </Button>
            <ExternalWithdrawButton
              defaultAsset="PI"
              availableBalance={enrichedCoins.find((c) => c.symbol === "PI")?.balance || 0}
            />
            <Button className="min-h-12 bg-primary hover:bg-primary/90 text-primary-foreground" onClick={() => setAddModalOpen(true)}>
              <Plus className="w-4 h-4 mr-1.5" /> Add Coin (SOL / XRP / TON)
            </Button>
          </div>
        </div>

        {!isAuthenticated ? (
          <Card className="border-dashed p-8 text-center space-y-3">
            <p className="text-base font-bold">No data yet - Connect Pi Wallet</p>
            <p className="text-xs text-muted-foreground">
              TEOS never invents balances. Sign in with Pi Network for live Horizon balances or test in Demo Mode.
            </p>
            <div className="flex justify-center gap-3 pt-1">
              <Button className="min-h-12 bg-primary text-primary-foreground" onClick={() => router.push("/login")}>
                Connect Pi Wallet
              </Button>
              <Button variant="outline" className="min-h-12" onClick={() => enterDemoMode()}>
                Try Demo as @demo_user
              </Button>
            </div>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {enrichedCoins.map((c) => (
              <Card key={c.symbol} className="border-accent/20">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <CardTitle className="text-base">{c.name} ({c.symbol})</CardTitle>
                      <CardDescription className="text-xs">
                        {c.network} · {c.source}
                      </CardDescription>
                    </div>
                    <Badge variant="outline" className="font-mono text-[11px] max-w-[160px] truncate">
                      {c.address}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-baseline justify-between">
                    <div>
                      <span className="text-2xl font-bold tabular-nums">
                        {c.balance} {c.symbol}
                      </span>
                      <p className="text-xs text-muted-foreground mt-0.5 tabular-nums">
                        Live Price:{" "}
                        {c.liveUsdPrice !== null
                          ? `$${c.liveUsdPrice.toLocaleString(undefined, { maximumFractionDigits: 4 })}`
                          : "Oracle Unavailable"}
                        {c.change24hPct !== null && (
                          <span className={c.change24hPct >= 0 ? " text-emerald-600 ml-1.5" : " text-destructive ml-1.5"}>
                            ({c.change24hPct >= 0 ? "+" : ""}
                            {c.change24hPct}%)
                          </span>
                        )}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-muted-foreground tabular-nums">
                      {c.livePiPrice !== null ? `≈ ${(c.balance * c.livePiPrice).toFixed(2)} π` : "—"}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <Button size="sm" variant="outline" className="min-h-12" onClick={() => setSendCoin(c)}>
                      <Send className="w-3.5 h-3.5 mr-1" /> Send
                    </Button>
                    <Button size="sm" variant="outline" className="min-h-12" onClick={() => setReceiveCoin(c)}>
                      <QrCode className="w-3.5 h-3.5 mr-1" /> Receive
                    </Button>
                    <Button size="sm" className="min-h-12 bg-primary text-primary-foreground" asChild>
                      <Link href="/exchange">
                        <ArrowLeftRight className="w-3.5 h-3.5 mr-1" /> Swap
                      </Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        <TeosContractBadge compact />

        <TeosWalletPanel />

        <FinancialDisclaimer />
      </div>

      {/* Send Modal */}
      <Dialog open={Boolean(sendCoin)} onOpenChange={(o) => !o && setSendCoin(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Send {sendCoin?.name} ({sendCoin?.symbol})</DialogTitle>
            <DialogDescription>Available: {sendCoin?.balance} {sendCoin?.symbol}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSend} className="space-y-3">
            <div>
              <Label className="text-xs">Recipient Pi Handle or Wallet Address</Label>
              <Input className="min-h-12" value={recipient} onChange={(e) => setRecipient(e.target.value)} required />
            </div>
            <div>
              <Label className="text-xs">Amount ({sendCoin?.symbol})</Label>
              <Input className="min-h-12" type="number" step="0.001" min="0.001" value={amount} onChange={(e) => setAmount(e.target.value)} required />
            </div>
            <Button type="submit" className="w-full min-h-12 bg-primary text-primary-foreground">Confirm Transfer</Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Receive QR Modal */}
      <Dialog open={Boolean(receiveCoin)} onOpenChange={(o) => !o && setReceiveCoin(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Receive {receiveCoin?.name}</DialogTitle>
            <DialogDescription>{receiveCoin?.network}</DialogDescription>
          </DialogHeader>
          {receiveCoin && (
            <div className="flex flex-col items-center gap-3 py-2 text-center">
              <QrSvg value={`${receiveCoin.symbol.toLowerCase()}:${receiveCoin.address}`} size={168} />
              <p className="font-mono text-xs break-all bg-muted px-3 py-2 rounded">{receiveCoin.address}</p>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Add Coin Modal */}
      <Dialog open={addModalOpen} onOpenChange={setAddModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Multi-Chain Asset</DialogTitle>
            <DialogDescription>Enable additional digital assets in your TEOS Wallet</DialogDescription>
          </DialogHeader>
          <Input placeholder="Search SOL, XRP, TON..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="min-h-12" />
          <div className="space-y-2 mt-2">
            {EXTRA_COINS.filter(
              (c) =>
                c.symbol.toLowerCase().includes(searchQuery.toLowerCase()) ||
                c.name.toLowerCase().includes(searchQuery.toLowerCase()),
            ).map((c) => {
              const added = state.v3.multiCoins.some((mc) => mc.symbol === c.symbol)
              return (
                <div key={c.symbol} className="flex items-center justify-between rounded-lg border p-3 text-xs">
                  <div>
                    <p className="font-semibold text-sm">{c.name} ({c.symbol})</p>
                    <p className="text-muted-foreground">{c.network}</p>
                  </div>
                  <Button
                    size="sm"
                    className="min-h-10"
                    disabled={added}
                    onClick={() => {
                      bankingStore.addMultiCoin(c.symbol, c.name, c.network)
                      toast({ title: `${c.symbol} Added to Wallet` })
                    }}
                  >
                    {added ? "Added" : "Add"}
                  </Button>
                </div>
              )
            })}
          </div>
        </DialogContent>
      </Dialog>
    </TeosPageShell>
  )
}
