"use client"

import type React from "react"
import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/contexts/auth-context"
import { AppShell } from "@/components/app-shell"
import { bankingStore, getEffectiveRate, useBankingStore } from "@/lib/banking-store"
import type { Currency, Wallet as WalletTypeDef, WalletType } from "@/lib/wallet"
import { useLiveMarket } from "@/hooks/use-live-market"
import { ExternalWithdrawButton } from "@/components/external-withdraw-dialog"
import { FinancialDisclaimer } from "@/components/financial-disclaimer"
import { TeosContractBadge } from "@/components/teos-contract-badge"
import { TeosWalletPanel } from "@/components/teos-wallet-panel"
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
  ExternalLink,
} from "lucide-react"

interface ApiFXRate {
  from: string
  to: string
  rate: number
  source: string
  lastUpdated: string
}

export function WalletsView() {
  const { isAuthenticated, isLoading, isDemoMode, user } = useAuth()
  const router = useRouter()
  const { toast } = useToast()
  const state = useBankingStore()
  const { market, explorer, refreshExplorer } = useLiveMarket()

  const [fxRates, setFxRates] = useState<ApiFXRate[]>([])
  const [refreshingRates, setRefreshingRates] = useState(false)

  const [createOpen, setCreateOpen] = useState(false)
  const [newWalletType, setNewWalletType] = useState<WalletType>("custodial")
  const [newWalletCurrency, setNewWalletCurrency] = useState<Currency>("EGP")
  const [newWalletName, setNewWalletName] = useState("")

  const [fromWalletId, setFromWalletId] = useState<string>("")
  const [toWalletId, setToWalletId] = useState<string>("")
  const [swapAmount, setSwapAmount] = useState<string>("")

  const [arOpen, setArOpen] = useState(false)
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 })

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
    if (!isDemoMode) {
      toast({ title: "Demo Mode Only", description: "Additional simulated sub-wallets can be created in Demo Mode." })
      return
    }
    const uid = user?.id || "primary"
    const created = bankingStore.createWallet(uid, newWalletType, newWalletCurrency, newWalletName)
    toast({
      title: "Demo Wallet Created",
      description: `${created.name} (${created.currency}) is ready.`,
    })
    setNewWalletName("")
    setCreateOpen(false)
  }

  const handleExecuteSwap = () => {
    if (!isDemoMode) {
      toast({
        title: "Use Live Exchange Desk",
        description: "Open /exchange for live CoinGecko-quoted swaps.",
      })
      router.push("/exchange")
      return
    }
    const amount = Number.parseFloat(swapAmount)
    if (!fromWalletId || !toWalletId || !Number.isFinite(amount) || amount <= 0) return
    try {
      const result = bankingStore.executeFXSwap({
        fromWalletId,
        toWalletId,
        amount,
        userId: user?.id,
        piUsername: user?.piUsername || "demo_user",
        userRole: user?.role,
      })
      toast({
        title: "DEMO - NOT REAL MONEY: FX Swap Executed",
        description: `Converted ${amount.toLocaleString()} ${fromWallet?.currency} -> ${result.convertedNet.toLocaleString()} ${toWallet?.currency}.`,
      })
      setSwapAmount("")
    } catch (err: unknown) {
      toast({ title: "Swap Failed", description: err instanceof Error ? err.message : "Failed.", variant: "destructive" })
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
          ? `${syncedCount} signed Pi transfer(s) updated.`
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
  const demoPiBal = state.wallets.find((w) => w.currency === "PI")?.availableBalance ?? 0
  const availablePi = isDemoMode ? demoPiBal : explorer.balancePi ?? 0

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight">Wallets, FX Desk &amp; Offline Rails</h1>
              {isDemoMode ? (
                <Badge className="bg-amber-400 text-[#0B1A3A] font-bold">DEMO - NOT REAL MONEY</Badge>
              ) : (
                <Badge className="bg-emerald-600 text-white">REAL ON-CHAIN PI CUSTODY</Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground">
              {isDemoMode
                ? "Simulated multi-currency vaults, 3D AR Wallet view, and QR/NFC offline queue"
                : "Verified Pi Mainnet Horizon balance, external withdrawals, and live market FX quotes"}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <ExternalWithdrawButton defaultAsset="PI" availableBalance={availablePi} buttonLabel="External Withdraw" />
            <Button variant="outline" size="sm" className="min-h-12" onClick={() => setArOpen(true)}>
              <Box className="w-4 h-4 mr-1.5 text-primary" />
              AR View
            </Button>
            {isDemoMode && (
              <Dialog open={createOpen} onOpenChange={setCreateOpen}>
                <DialogTrigger asChild>
                  <Button size="sm" className="min-h-12">
                    <Plus className="w-4 h-4 mr-1.5" />
                    New Demo Wallet
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Create Demo Wallet</DialogTitle>
                    <DialogDescription>Open a simulated EGP, USD, SAR, or Pi wallet in Demo Mode</DialogDescription>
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
                          <SelectItem value="custodial">Custodial</SelectItem>
                          <SelectItem value="non_custodial">Non-Custodial</SelectItem>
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
                    <Button onClick={handleCreateWallet} className="w-full min-h-12">
                      Create Demo Wallet
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            )}
          </div>
        </div>

        <PiWalletConnector />

        {!isDemoMode && (
          <Card className="border-[#593B8B]/30">
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base">Verified Pi Mainnet Account</CardTitle>
                  <CardDescription>{explorer.source || "Pi Mainnet / Stellar Horizon Explorer"}</CardDescription>
                </div>
                <Button variant="outline" size="sm" className="min-h-10" onClick={refreshExplorer}>
                  <RefreshCw className="w-3.5 h-3.5 mr-1.5" /> Refresh On-Chain
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {explorer.balancePi !== null ? (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 bg-muted/20">
                  <div>
                    <p className="text-xs text-muted-foreground">Live On-Chain Balance</p>
                    <p className="text-3xl font-bold tabular-nums">{explorer.balancePi.toLocaleString()} π</p>
                    {market?.piUsd != null && (
                      <p className="text-xs text-muted-foreground">
                        ≈ ${(explorer.balancePi * market.piUsd).toLocaleString(undefined, { maximumFractionDigits: 2 })} USD ({market.piSource})
                      </p>
                    )}
                  </div>
                  {explorer.explorerAccountUrl && (
                    <a
                      href={explorer.explorerAccountUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#593B8B] dark:text-amber-300 hover:underline"
                    >
                      Inspect on Explorer <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed p-6 text-center text-xs text-muted-foreground">
                  {explorer.message || "No data yet - Connect Pi Wallet with a valid Mainnet G... address."}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {isDemoMode && (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <Card className="lg:col-span-6">
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <ArrowLeftRight className="w-4 h-4 text-primary" />
                    Demo FX Swap
                  </CardTitle>
                  <CardDescription>0.20% simulated spread in Demo Mode</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label className="text-xs">From Wallet</Label>
                      <Select value={fromWalletId} onValueChange={setFromWalletId}>
                        <SelectTrigger className="min-h-11">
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
                        <SelectTrigger className="min-h-11">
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
                      className="min-h-11"
                      value={swapAmount}
                      onChange={(e) => setSwapAmount(e.target.value)}
                    />
                  </div>

                  {swapQuote && (
                    <div className="rounded-lg border bg-muted/40 p-3 space-y-1 text-xs">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Demo Rate</span>
                        <span className="font-mono font-medium">
                          1 {fromWallet?.currency} = {swapQuote.rate} {toWallet?.currency}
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
                    className="w-full min-h-12"
                    onClick={handleExecuteSwap}
                    disabled={!swapQuote || fromWalletId === toWalletId}
                  >
                    Simulate Demo Convert
                  </Button>
                </CardContent>
              </Card>

              <Card className="lg:col-span-6">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-base">Exchange Rate Feed</CardTitle>
                      <CardDescription className="text-xs">Live CoinGecko Pi + Reference FX</CardDescription>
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
                          <p className="text-[11px] text-muted-foreground truncate">{rate.source}</p>
                        </div>
                      )
                    })}
                  </div>
                </CardContent>
              </Card>
            </div>

            <Tabs defaultValue="all" className="w-full">
              <TabsList className="grid w-full max-w-md grid-cols-3">
                <TabsTrigger value="all">Demo All ({state.wallets.length})</TabsTrigger>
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
          </>
        )}

        <Card className="border-primary/20">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base flex items-center gap-2">
                  <QrCode className="w-4 h-4 text-primary" />
                  Offline Payment Mode (QR · NFC · Satellite Queue)
                </CardTitle>
                <CardDescription>
                  Create cryptographically signed Pi payloads offline; sync when online
                </CardDescription>
              </div>
              <Button size="sm" variant="outline" className="min-h-10" onClick={handleSyncOfflineQueue}>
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
                  <Select value={offlineChannel} onValueChange={(v) => setOfflineChannel(v as "QR" | "NFC" | "SATELLITE")}>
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
              <Button type="submit" className="w-full min-h-12" size="sm">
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
                        {item.amountPi} π -&gt; {item.receiver} ({item.channel})
                      </p>
                      <p className="text-muted-foreground font-mono truncate">
                        Sig: {item.signature.slice(0, 18)}… · PQC: {item.pqcTag}
                      </p>
                    </div>
                    <Badge
                      variant="secondary"
                      className={item.synced ? "bg-emerald-500/10 text-emerald-600" : "bg-amber-500/10 text-amber-600"}
                    >
                      {item.synced ? (
                        <span className="flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Synced
                        </span>
                      ) : (
                        "Queued Offline"
                      )}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {isDemoMode && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Hash className="w-4 h-4 text-primary" />
                Demo Double-Entry Ledger
              </CardTitle>
              <CardDescription>SHA-256 hash-linked Demo Mode entries</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {state.ledgerEntries.slice(0, 6).map((entry) => (
                <div key={entry.id} className="flex flex-wrap items-center justify-between gap-2 p-3 border rounded-lg text-xs">
                  <div>
                    <p className="font-semibold">
                      {entry.debitAccount} -&gt; {entry.creditAccount} ({entry.type})
                    </p>
                    <p className="font-mono text-muted-foreground">Hash: {entry.hash.slice(0, 24)}…</p>
                  </div>
                  <div className="text-right tabular-nums">
                    <p className="font-bold">
                      {entry.amountFrom.toLocaleString()} {entry.currencyFrom} -&gt; {entry.amountTo.toLocaleString()} {entry.currencyTo}
                    </p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Wallet Architecture</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex items-start gap-3">
              <Lock className="w-5 h-5 text-primary mt-0.5 shrink-0" />
              <div>
                <h4 className="font-semibold text-sm">Quantum Encryption</h4>
                <p className="text-xs text-muted-foreground mt-1">
                  AES-256-GCM + ML-KEM-768 hybrid encryption with tiered compliance checks.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Unlock className="w-5 h-5 text-amber-500 mt-0.5 shrink-0" />
              <div>
                <h4 className="font-semibold text-sm">Non-Custodial Pi Bridge</h4>
                <p className="text-xs text-muted-foreground mt-1">
                  Self-custody cryptographic public keys queried against Pi Mainnet Horizon.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Shield className="w-5 h-5 text-emerald-600 mt-0.5 shrink-0" />
              <div>
                <h4 className="font-semibold text-sm">100% Withdrawable</h4>
                <p className="text-xs text-muted-foreground mt-1">
                  Withdraw available balances anytime to external Pi, Stellar, ETH, or SOL addresses.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <TeosContractBadge compact />

        <TeosWalletPanel />

        <FinancialDisclaimer />
      </div>

      <Dialog open={arOpen} onOpenChange={setArOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Box className="w-5 h-5 text-primary" />
              AR Spatial Multi-Currency Wallet View
            </DialogTitle>
            <DialogDescription>
              Move cursor or touch across the spatial card layer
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
              {(isDemoMode
                ? state.wallets.slice(0, 4).map((w) => ({
                    id: w.id,
                    label: `${w.currency} Demo Layer`,
                    balance: `${w.balance.toLocaleString(undefined, { maximumFractionDigits: 2 })} ${w.currency}`,
                    name: w.name,
                  }))
                : [
                    {
                      id: "real_pi",
                      label: "Pi Mainnet Spatial Layer",
                      balance: explorer.balancePi !== null ? `${explorer.balancePi.toLocaleString()} PI` : "0 PI",
                      name: explorer.connected ? "Verified On-Chain Balance" : "Connect Pi Wallet",
                    },
                  ]
              ).map((w) => (
                <div
                  key={w.id}
                  className="rounded-xl border border-white/15 bg-white/10 backdrop-blur-md p-4 shadow-xl"
                >
                  <div className="flex items-center justify-between text-xs text-slate-300">
                    <span>{w.label}</span>
                    <Badge variant="outline" className="border-white/25 text-white text-[10px]">
                      {isDemoMode ? "DEMO" : "Pi Mainnet"}
                    </Badge>
                  </div>
                  <p className="text-2xl font-bold tabular-nums mt-2">{w.balance}</p>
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
                {wallet.type === "custodial" ? "Demo Custodial" : "Demo Non-Custodial"} · {wallet.currency}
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
          <p className="text-xs text-muted-foreground">Demo Balance (Not Real Money)</p>
          <p className="text-2xl font-bold tabular-nums mt-0.5">
            {symbol}
            {wallet.balance.toLocaleString(undefined, { maximumFractionDigits: 4 })}
            {suffix}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Button size="sm" onClick={() => onNavigate("/deposit")} className="min-h-11">
            <ArrowDownLeft className="w-4 h-4 mr-1.5" />
            Deposit
          </Button>
          <Button size="sm" variant="outline" onClick={() => onNavigate("/withdraw")} className="min-h-11">
            <ArrowUpRight className="w-4 h-4 mr-1.5" />
            Withdraw
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
