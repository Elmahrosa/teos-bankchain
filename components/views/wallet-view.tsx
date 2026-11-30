"use client"

import { useState } from "react"
import Link from "next/link"
import { TeosPageShell } from "@/components/teos-page-shell"
import { bankingStore, useBankingStore, type MultiCryptoWalletItem } from "@/lib/banking-store"
import { QrSvg } from "@/components/confetti-celebration"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Wallet, Send, QrCode, ArrowLeftRight, Plus } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

const EXTRA_COINS = [
  { symbol: "SOL", name: "Solana", network: "Solana Mainnet" },
  { symbol: "XRP", name: "Ripple XRP", network: "XRPL Ledger" },
  { symbol: "TON", name: "Toncoin", network: "TON Network" },
]

export function MultiCryptoWalletView() {
  const state = useBankingStore()
  const { toast } = useToast()

  const [sendCoin, setSendCoin] = useState<MultiCryptoWalletItem | null>(null)
  const [receiveCoin, setReceiveCoin] = useState<MultiCryptoWalletItem | null>(null)
  const [addModalOpen, setAddModalOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [recipient, setRecipient] = useState("@cairo_pioneer")
  const [amount, setAmount] = useState("1")

  const totalPiValue = state.v3.multiCoins.reduce((s, c) => s + c.balance * c.priceInPi, 0)
  const usdRate = state.v3.preferencesV10.piUsdRate || 20.5

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault()
    if (!sendCoin) return
    try {
      const amt = Number.parseFloat(amount)
      bankingStore.transferMultiCoin(sendCoin.symbol, amt, recipient)
      toast({ title: `Sent ${amt} ${sendCoin.symbol}`, description: `Delivered to ${recipient}` })
      setSendCoin(null)
    } catch (err: any) {
      toast({ title: "Transfer Failed", description: err.message, variant: "destructive" })
    }
  }

  return (
    <TeosPageShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
                <Wallet className="w-6 h-6 text-[#593B8B]" />
                TEOS Multi-Coin Crypto Wallet
              </h1>
              <Badge className="bg-emerald-600 text-white">Self-Custody Bridge</Badge>
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              Total Portfolio: <strong>{totalPiValue.toFixed(2)} π</strong> (~${(totalPiValue * usdRate).toLocaleString()} USD)
            </p>
          </div>
          <Button className="bg-[#593B8B] hover:bg-[#492e75] text-white" onClick={() => setAddModalOpen(true)}>
            <Plus className="w-4 h-4 mr-1.5" /> Add Coin (SOL / XRP / TON)
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {state.v3.multiCoins.map((c) => (
            <Card key={c.symbol} className="border-[#593B8B]/20">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-base">{c.name} ({c.symbol})</CardTitle>
                    <CardDescription className="text-xs">{c.network}</CardDescription>
                  </div>
                  <Badge variant="outline" className="font-mono text-xs">{c.address}</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-baseline justify-between">
                  <span className="text-2xl font-bold tabular-nums">{c.balance} {c.symbol}</span>
                  <span className="text-xs text-muted-foreground">≈ {(c.balance * c.priceInPi).toFixed(2)} π</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <Button size="sm" variant="outline" onClick={() => setSendCoin(c)}>
                    <Send className="w-3.5 h-3.5 mr-1" /> Send
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setReceiveCoin(c)}>
                    <QrCode className="w-3.5 h-3.5 mr-1" /> Receive
                  </Button>
                  <Button size="sm" className="bg-[#593B8B] text-white" asChild>
                    <Link href="/exchange">
                      <ArrowLeftRight className="w-3.5 h-3.5 mr-1" /> Swap
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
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
              <Input value={recipient} onChange={(e) => setRecipient(e.target.value)} required />
            </div>
            <div>
              <Label className="text-xs">Amount ({sendCoin?.symbol})</Label>
              <Input type="number" step="0.001" min="0.001" value={amount} onChange={(e) => setAmount(e.target.value)} required />
            </div>
            <Button type="submit" className="w-full bg-[#593B8B] text-white">Confirm Transfer</Button>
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
          <Input placeholder="Search SOL, XRP, TON..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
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
