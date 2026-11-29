"use client"

import type React from "react"
import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/contexts/auth-context"
import { AppShell } from "@/components/app-shell"
import { bankingStore, getEffectiveRate, useBankingStore } from "@/lib/banking-store"
import type { Currency, Wallet as WalletTypeDef, WalletType } from "@/lib/wallet"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { PiWalletConnector } from "@/components/pi-wallet-connector"
import { useToast } from "@/hooks/use-toast"
import {
  Lock,
  Unlock,
  ArrowUpRight,
  ArrowDownLeft,
  Shield,
  Plus,
  TrendingUp,
  RefreshCw,
  ArrowLeftRight,
  QrCode,
  Nfc,
  Satellite,
  Box,
  CheckCircle2,
  Hash,
} from "lucide-react"

interface ApiFXRate {
  from: string
  to: string
  rate: number
  source: string
  lastUpdated: string
}

export function WalletsView() {
  const { isAuthenticated, isLoading, user } = useAuth()
  const router = useRouter()
  const { toast } = useToast()
  const state = useBankingStore()

  const [fxRates, setFxRates] = useState<ApiFXRate[]>([])
  const [refreshingRates, setRefreshingRates] = useState(false)

  // Create Wallet dialog
  const [createOpen, setCreateOpen] = useState(false)
  const [newWalletType, setNewWalletType] = useState<WalletType>("custodial")
  const [newWalletCurrency, setNewWalletCurrency] = useState<Currency>("EGP")
  const [newWalletName, setNewWalletName] = useState("")

  // Instant FX Swap state
  const [fromWalletId, setFromWalletId] = useState<string>("")
  const [toWalletId, setToWalletId] = useState<string>("")
  const [swapAmount, setSwapAmount] = useState<string>("")

  // AR Spatial View state
  const [arOpen, setArOpen] = useState(false)
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 })

  // Offline QR / NFC transfer modal state
  const [offlineReceiver, setOfflineReceiver] = useState("@merchant_cairo")
  const [offlineAmount, setOfflineAmount] = useState("15")
  const [offlineChannel, setOfflineChannel] = useState<"QR" | "NFC" | "SATELLITE">("QR")

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/login")
    }
  }, [isAuthenticated, isLoading, router])

  useEffect(() => {
    if (state.wallets.length >= 2 && (!fromWalletId || !toWalletId)) {
      setFromWalletId(state.wallets[0].id)
      setToWalletId(state.wallets[1].id)
    }
  }, [state.wallets, fromWalletId, toWalletId])

  const loadRates = async () => {
    setRefreshingRates(true)
    try {
      const res = await fetch("/api/v1/fx/rates")
      const data = await res.json()
      if (Array.isArray(data.rates)) {
        setFxRates(data.rates)
      }
    } catch {
      // keep existing
    } finally {
      setRefreshingRates(false)
    }
  }

  useEffect(() => {
    loadRates()
  }, [])

  const fromWallet = state.wallets.find((w) => w.id === fromWalletId)
  const toWallet = state.wallets.find((w) => w.id === toWalletId)

  const swapQuote = useMemo(() => {
    const amount = Number.parseFloat(swapAmount) || 0
    if (!fromWallet || !toWallet || amount <= 0) return null
    const { rate, isManualOverride } = getEffectiveRate(
      fromWallet.currency,
      toWallet.currency,
      state.manualFxOverrides,
    )
    const gross = amount * rate
    const fee = gross * 0.002
    const net = gross - fee
    return { rate, isManualOverride, fee, net }
  }, [fromWallet, toWallet, swapAmount, state.manualFxOverrides])

  const handleCreateWallet = () => {
    const uid = user?.id || "primary"
    const created = bankingStore.createWallet(uid, newWalletType, newWalletCurrency, newWalletName)
    toast({
      title: "Wallet Created",
      description: `${created.name} (${created.currency}) is ready.`,
    })
    setNewWalletName("")
    setCreateOpen(false)
  }

  const handleExecuteSwap = () => {
    const amount = Number.parseFloat(swapAmount)
    if (!fromWalletId || !toWalletId || !Number.isFinite(amount) || amount <= 0) return
    try {
      const result = bankingStore.executeFXSwap({
        fromWalletId,
        toWalletId,
        amount,
        userId: user?.id,
        piUsername: user?.piUsername || "pioneer",
        userRole: user?.role,
      })
      toast({
        title: "FX Swap Executed",
        description: `Converted ${amount.toLocaleString()} ${fromWallet?.currency} → ${result.convertedNet.toLocaleString()} ${toWallet?.currency}.`,
      })
      setSwapAmount("")
    } catch (err: any) {
      toast({ title: "Swap Failed", description: err.message, variant: "destructive" })
    }
  }

  const handleCreateOfflineTransfer = async (e: React.FormEvent) => {
    e.preventDefault()
    const amount = Number.parseFloat(offlineAmount)
    if (!Number.isFinite(amount) || amount <= 0 || !offlineReceiver.trim()) return
    const item = await bankingStore.createOfflineTransfer(offlineReceiver.trim(), amount, offlineChannel)
    toast({
      title: `Signed ${offlineChannel} Payload Queued`,
      description: `${item.amountPi} π to ${item.receiver} queued (PQC sig: ${item.pqcTag})`,
    })
  }

  const handleSyncOfflineQueue = () => {
    const { syncedCount } = bankingStore.syncOfflineQueue()
    toast({
      title: syncedCount > 0 ? "Offline Queue Synced" : "Queue Already Synced",
      description:
        syncedCount > 0
          ? `${syncedCount} signed Pi transfer(s) settled to Mainnet.`
          : "All offline transfers are up to date.",
    })
  }

  if (isLoading || !isAuthenticated) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    )
  }

  const pendingOfflineCount = state.offlineQueue.filter((q) => !q.synced).length

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Wallets, FX Desk &amp; Offline Rails</h1>
            <p className="text-sm text-muted-foreground">
              Double-entry immutable ledger, 3D AR Wallet view, and QR/NFC offline Pi transfers
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => setArOpen(true)}>
              <Box className="w-4 h-4 mr-1.5 text-primary" />
              AR View
            </Button>
            <Dialog open={createOpen} onOpenChange={setCreateOpen}>
              <DialogTrigger asChild>
                <Button size="sm">
                  <Plus className="w-4 h-4 mr-1.5" />
                  New Wallet
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create New Wallet</DialogTitle>
                  <DialogDescription>Open an additional EGP, USD, SAR, or Pi wallet</DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-2">
                  <div className="space-y-1.5">
                    <Label>Wallet Name</Label>
                    <Input
                      placeholder="e.g., Operating Reserve"
                      value={newWalletName}
                      onChange={(e) => setNewWalletName(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Custody Type</Label>
                    <Select value={newWalletType} onValueChange={(v) => setNewWalletType(v as WalletType)}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="custodial">Custodial (Bank-managed)</SelectItem>
                        <SelectItem value="non_custodial">Non-Custodial (Self-custody)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Currency</Label>
                    <Select value={newWalletCurrency} onValueChange={(v) => setNewWalletCurrency(v as Currency)}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="EGP">Egyptian Pound (EGP)</SelectItem>
                        <SelectItem value="USD">US Dollar (USD)</SelectItem>
                        <SelectItem value="SAR">Saudi Riyal (SAR)</SelectItem>
                        <SelectItem value="PI">Pi Network (π)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <Button onClick={handleCreateWallet} className="w-full">
                    Create Wallet
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        <PiWalletConnector />

        {/* Instant FX Swap + Live Rates */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Card className="lg:col-span-6">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <ArrowLeftRight className="w-4 h-4 text-primary" />
                Instant FX Swap
              </CardTitle>
              <CardDescription>0.20% transparent spread · Live Oracle + Founder Override Fallback</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">From Wallet</Label>
                  <Select value={fromWalletId} onValueChange={setFromWalletId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Source wallet" />
                    </SelectTrigger>
                    <SelectContent>
                      {state.wallets.map((w) => (
                        <SelectItem key={w.id} value={w.id}>
                          {w.currency} · {w.availableBalance.toLocaleString()}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">To Wallet</Label>
                  <Select value={toWalletId} onValueChange={setToWalletId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Destination wallet" />
                    </SelectTrigger>
                    <SelectContent>
                      {state.wallets.map((w) => (
                        <SelectItem key={w.id} value={w.id}>
                          {w.currency} · {w.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs">Amount to Convert ({fromWallet?.currency || "—"})</Label>
                <Input
                  type="number"
                  min="0.01"
                  step="0.01"
                  placeholder="Enter amount"
                  value={swapAmount}
                  onChange={(e) => setSwapAmount(e.target.value)}
                />
              </div>

              {swapQuote && (
                <div className="rounded-lg border bg-muted/40 p-3 space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">
                      Rate {swapQuote.isManualOverride ? "(Founder Manual)" : "(Live Oracle)"}
                    </span>
                    <span className="font-mono font-medium">
                      1 {fromWallet?.currency} = {swapQuote.rate} {toWallet?.currency}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Transparent Fee (0.20%)</span>
                    <span className="tabular-nums">
                      {swapQuote.fee.toFixed(2)} {toWallet?.currency}
                    </span>
                  </div>
                  <div className="flex justify-between pt-1 border-t font-semibold text-sm">
                    <span>Estimated Receive</span>
                    <span className="tabular-nums text-emerald-600 dark:text-emerald-400">
                      {swapQuote.net.toLocaleString(undefined, { maximumFractionDigits: 4 })} {toWallet?.currency}
                    </span>
                  </div>
                </div>
              )}

              <Button
                className="w-full"
                onClick={handleExecuteSwap}
                disabled={!swapQuote || fromWalletId === toWalletId}
              >
                Convert Now
              </Button>
            </CardContent>
          </Card>

          <Card className="lg:col-span-6">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base">Live Exchange Rates</CardTitle>
                  <CardDescription className="text-xs">Central Bank + Pi Oracle Feed</CardDescription>
                </div>
                <Button size="sm" variant="ghost" onClick={loadRates} disabled={refreshingRates}>
                  <RefreshCw className={`w-4 h-4 ${refreshingRates ? "animate-spin" : ""}`} />
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {fxRates.slice(0, 6).map((rate) => {
                  const pair = `${rate.from}/${rate.to}`
                  const effective = state.manualFxOverrides[pair] || rate.rate
                  return (
                    <div key={pair} className="border rounded-lg p-3">
                      <div className="flex items-center gap-1 mb-1">
                        <span className="text-xs font-semibold">{rate.from}</span>
                        <TrendingUp className="w-3 h-3 text-emerald-500" />
                        <span className="text-xs font-semibold">{rate.to}</span>
                      </div>
                      <p className="text-base font-bold tabular-nums">{effective.toFixed(4)}</p>
                      <p className="text-[11px] text-muted-foreground truncate">
                        {state.manualFxOverrides[pair] ? "Founder Override" : rate.source}
                      </p>
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Offline Payment Mode: QR + NFC + Satellite Delayed Sync */}
        <Card className="border-primary/20">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base flex items-center gap-2">
                  <QrCode className="w-4 h-4 text-primary" />
                  Offline Payment Mode (QR · NFC · Satellite Queue)
                </CardTitle>
                <CardDescription>
                  Create cryptographically signed Pi transfers offline; auto-syncs with retry backoff once online
                </CardDescription>
              </div>
              <Button size="sm" variant="outline" onClick={handleSyncOfflineQueue}>
                <Satellite className="w-4 h-4 mr-1.5" />
                Sync Offline Queue ({pendingOfflineCount})
              </Button>
            </div>
          </CardHeader>
          <CardContent className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <form onSubmit={handleCreateOfflineTransfer} className="lg:col-span-5 space-y-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Receiver Pi Handle</Label>
                <Input
                  value={offlineReceiver}
                  onChange={(e) => setOfflineReceiver(e.target.value)}
                  placeholder="@merchant_cairo"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1.5">
                  <Label className="text-xs">Amount (π)</Label>
                  <Input
                    type="number"
                    min="0.1"
                    step="0.1"
                    value={offlineAmount}
                    onChange={(e) => setOfflineAmount(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Channel</Label>
                  <Select value={offlineChannel} onValueChange={(v) => setOfflineChannel(v as any)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="QR">Signed QR</SelectItem>
                      <SelectItem value="NFC">NFC Tap</SelectItem>
                      <SelectItem value="SATELLITE">Satellite Burst</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <Button type="submit" className="w-full" size="sm">
                <Nfc className="w-4 h-4 mr-1.5" />
                Generate Signed Offline Transfer
              </Button>
            </form>

            <div className="lg:col-span-7 space-y-2">
              <p className="text-xs font-semibold text-muted-foreground">Offline Queue ({state.offlineQueue.length})</p>
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {state.offlineQueue.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-lg border bg-muted/20 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold">
                        {item.amountPi} π → {item.receiver} ({item.channel})
                      </p>
                      <p className="text-muted-foreground font-mono truncate">
                        Sig: {item.signature.slice(0, 18)}… · PQC: {item.pqcTag}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge
                        variant="secondary"
                        className={
                          item.synced
                            ? "bg-emerald-500/10 text-emerald-600"
                            : "bg-amber-500/10 text-amber-600"
                        }
                      >
                        {item.synced ? (
                          <span className="flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" /> Synced
                          </span>
                        ) : (
                          "Queued Offline"
                        )}
                      </Badge>
                      {!item.synced && (
                        <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => bankingStore.retryOfflineItem(item.id)}>
                          Retry
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Wallets Grid */}
        <Tabs defaultValue="all" className="w-full">
          <TabsList className="grid w-full max-w-md grid-cols-3">
            <TabsTrigger value="all">All ({state.wallets.length})</TabsTrigger>
            <TabsTrigger value="custodial">Custodial</TabsTrigger>
            <TabsTrigger value="non_custodial">Non-Custodial</TabsTrigger>
          </TabsList>

          {(["all", "custodial", "non_custodial"] as const).map((tab) => (
            <TabsContent key={tab} value={tab} className="mt-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {state.wallets
                  .filter((w) => (tab === "all" ? true : w.type === tab))
                  .map((wallet) => (
                    <WalletCard key={wallet.id} wallet={wallet} onNavigate={(path) => router.push(path)} />
                  ))}
              </div>
            </TabsContent>
          ))}
        </Tabs>

        {/* Double-Entry Immutable Ledger Stream */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Hash className="w-4 h-4 text-primary" />
              Immutable Double-Entry Ledger (`ledger_entries`)
            </CardTitle>
            <CardDescription>SHA-256 hash-linked accounting across all 4 currencies</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {state.ledgerEntries.slice(0, 6).map((entry) => (
              <div key={entry.id} className="flex flex-wrap items-center justify-between gap-2 p-3 border rounded-lg text-xs">
                <div>
                  <p className="font-semibold">
                    {entry.debitAccount} → {entry.creditAccount} ({entry.type})
                  </p>
                  <p className="font-mono text-muted-foreground">Hash: {entry.hash.slice(0, 24)}…</p>
                </div>
                <div className="text-right tabular-nums">
                  <p className="font-bold">
                    {entry.amountFrom.toLocaleString()} {entry.currencyFrom} → {entry.amountTo.toLocaleString()} {entry.currencyTo}
                  </p>
                  <p className="text-muted-foreground">
                    Rate {entry.fxRate} · Fee {entry.fee}
                  </p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Custody Overview */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Wallet Architecture</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex items-start gap-3">
              <Lock className="w-5 h-5 text-primary mt-0.5 shrink-0" />
              <div>
                <h4 className="font-semibold text-sm">Quantum Custodial Vaults</h4>
                <p className="text-xs text-muted-foreground mt-1">
                  AES-256-GCM + ML-KEM-768 hybrid encryption with tiered AML &amp; GOD LOCK sign-off.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Unlock className="w-5 h-5 text-amber-500 mt-0.5 shrink-0" />
              <div>
                <h4 className="font-semibold text-sm">Non-Custodial Pi Bridge</h4>
                <p className="text-xs text-muted-foreground mt-1">
                  Self-custody cryptographic public keys synchronized directly with Pi Mainnet.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Shield className="w-5 h-5 text-emerald-600 mt-0.5 shrink-0" />
              <div>
                <h4 className="font-semibold text-sm">Role-Based Guardrails</h4>
                <p className="text-xs text-muted-foreground mt-1">
                  Automated Tier 1–3 escalation &amp; real-time Fraud AI velocity protection.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* AR Spatial Wallet 3D Tilt Modal */}
      <Dialog open={arOpen} onOpenChange={setArOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Box className="w-5 h-5 text-primary" />
              AR Spatial Multi-Currency Wallet View
            </DialogTitle>
            <DialogDescription>
              Move cursor or touch across the spatial cards to inspect floating live balances in 3D perspective
            </DialogDescription>
          </DialogHeader>
          <div
            onMouseMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect()
              const x = (e.clientX - rect.left) / rect.width - 0.5
              const y = (e.clientY - rect.top) / rect.height - 0.5
              setTilt({ rx: -y * 18, ry: x * 18 })
            }}
            onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
            className="py-6 px-3 rounded-xl bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-white"
            style={{ perspective: "900px" }}
          >
            <div
              className="grid grid-cols-1 sm:grid-cols-2 gap-3 transition-transform duration-150 ease-out"
              style={{ transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)` }}
            >
              {state.wallets.slice(0, 4).map((w) => (
                <div
                  key={w.id}
                  className="rounded-xl border border-white/15 bg-white/10 backdrop-blur-md p-4 shadow-xl"
                >
                  <div className="flex items-center justify-between text-xs text-slate-300">
                    <span>{w.currency} Spatial Layer</span>
                    <Badge variant="outline" className="border-white/25 text-white text-[10px]">
                      {w.type === "non_custodial" ? "Pi Mainnet" : "Vault"}
                    </Badge>
                  </div>
                  <p className="text-2xl font-bold tabular-nums mt-2">
                    {w.balance.toLocaleString(undefined, { maximumFractionDigits: 2 })} {w.currency}
                  </p>
                  <p className="text-[11px] text-slate-300 mt-1 truncate">{w.name}</p>
                </div>
              ))}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </AppShell>
  )
}

function WalletCard({ wallet, onNavigate }: { wallet: WalletTypeDef; onNavigate: (path: string) => void }) {
  const symbol = wallet.currency === "PI" ? "π " : wallet.currency === "USD" ? "$" : ""
  const suffix = wallet.currency === "EGP" || wallet.currency === "SAR" ? ` ${wallet.currency}` : ""

  return (
    <Card className="overflow-hidden">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                wallet.type === "custodial" ? "bg-primary/10" : "bg-amber-500/10"
              }`}
            >
              {wallet.type === "custodial" ? (
                <Lock className="w-4 h-4 text-primary" />
              ) : (
                <Unlock className="w-4 h-4 text-amber-500" />
              )}
            </div>
            <div className="min-w-0">
              <CardTitle className="text-base truncate">{wallet.name}</CardTitle>
              <CardDescription className="text-xs">
                {wallet.type === "custodial" ? "Custodial" : "Non-Custodial"} · {wallet.currency}
              </CardDescription>
            </div>
          </div>
          <Badge variant="outline" className="capitalize shrink-0">
            {wallet.status}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <p className="text-xs text-muted-foreground">Total Balance</p>
          <p className="text-2xl font-bold tabular-nums mt-0.5">
            {symbol}
            {wallet.balance.toLocaleString(undefined, { maximumFractionDigits: 4 })}
            {suffix}
          </p>
          <div className="flex gap-4 mt-1 text-xs text-muted-foreground tabular-nums">
            <span>Available: {wallet.availableBalance.toLocaleString()}</span>
            {wallet.reservedBalance > 0 && <span>Reserved: {wallet.reservedBalance.toLocaleString()}</span>}
          </div>
        </div>

        {wallet.publicKey && (
          <div className="bg-muted p-2.5 rounded-lg text-xs">
            <p className="text-muted-foreground mb-0.5">Public Key</p>
            <p className="font-mono break-all text-[11px]">{wallet.publicKey}</p>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2">
          <Button size="sm" onClick={() => onNavigate("/deposit")} className="h-9">
            <ArrowDownLeft className="w-4 h-4 mr-1.5" />
            Deposit
          </Button>
          <Button size="sm" variant="outline" onClick={() => onNavigate("/withdraw")} className="h-9">
            <ArrowUpRight className="w-4 h-4 mr-1.5" />
            Withdraw
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
