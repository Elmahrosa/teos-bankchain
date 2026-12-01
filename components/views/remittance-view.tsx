"use client"

import type React from "react"
import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/contexts/auth-context"
import { AppShell } from "@/components/app-shell"
import {
  bankingStore,
  REMITTANCE_CORRIDORS,
  useBankingStore,
  type GlobalRemittanceRecord,
} from "@/lib/banking-store"
import { useLiveMarket } from "@/hooks/use-live-market"
import { isPiBrowser, isPiBrowserEnvironment, piPay } from "@/src/pi"
import { ExternalWithdrawButton } from "@/components/external-withdraw-dialog"
import { FinancialDisclaimer } from "@/components/financial-disclaimer"
import { ConfettiCelebration, QrSvg } from "@/components/confetti-celebration"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Globe,
  Send,
  Zap,
  CheckCircle2,
  Share2,
  Clock,
  ArrowRight,
  Sparkles,
  Filter,
} from "lucide-react"
import { useToast } from "@/hooks/use-toast"

// Standard fiat USD FX reference ratios used only as currency multiplier against live CoinGecko Pi/USD
const FIAT_PER_USD: Record<string, number> = {
  USD: 1,
  AED: 3.6725,
  EGP: 49.5,
  SAR: 3.75,
  IDR: 15850,
  NGN: 1620,
  PHP: 58.2,
  VND: 25400,
}

export function RemittanceView() {
  const { isAuthenticated, isLoading, isDemoMode } = useAuth()
  const router = useRouter()
  const { toast } = useToast()
  const state = useBankingStore()
  const { market, telemetry, explorer } = useLiveMarket()

  const [selectedCountry, setSelectedCountry] = useState<GlobalRemittanceRecord["country"]>("Egypt")
  const [receiver, setReceiver] = useState("@cairo_pioneer")
  const [amountPi, setAmountPi] = useState("10")
  const [sending, setSending] = useState(false)
  const [receipt, setReceipt] = useState<GlobalRemittanceRecord | null>(null)
  const [realTxHash, setRealTxHash] = useState<string | null>(null)
  const [showConfetti, setShowConfetti] = useState(false)
  const [historyFilter, setHistoryFilter] = useState<string>("all")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [deliveryMethod, setDeliveryMethod] = useState<"Instant Bank" | "Cash Pickup">("Instant Bank")

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/login")
    }
  }, [isAuthenticated, isLoading, router])

  const corridor = useMemo(
    () => REMITTANCE_CORRIDORS.find((c) => c.country === selectedCountry) || REMITTANCE_CORRIDORS[1],
    [selectedCountry],
  )

  const livePiUsd = market?.piUsd ?? null
  const liveCorridorRate = useMemo(() => {
    if (livePiUsd === null) return null
    const fiatPerUsd = FIAT_PER_USD[corridor.currency] ?? 1
    return Number((livePiUsd * fiatPerUsd).toFixed(2))
  }, [livePiUsd, corridor.currency])

  const parsedPi = Number.parseFloat(amountPi) || 0
  const convertedLocal = liveCorridorRate !== null ? parsedPi * liveCorridorRate : null
  const demoPiBal = state.wallets.find((w) => w.currency === "PI")?.availableBalance ?? 0
  const availablePi = isDemoMode ? demoPiBal : explorer.balancePi ?? 0

  const filteredHistory = useMemo(() => {
    if (!isDemoMode) return []
    return state.remittancesV2.filter((r) => {
      const countryOk = historyFilter === "all" || r.country === historyFilter
      const statusOk = statusFilter === "all" || r.status === statusFilter
      return countryOk && statusOk
    })
  }, [isDemoMode, state.remittancesV2, historyFilter, statusFilter])

  const handleSendRemittance = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!Number.isFinite(parsedPi) || parsedPi <= 0 || !receiver.trim()) return
    if (telemetry?.globalKillSwitch) {
      toast({ title: "Transfers Paused", description: telemetry.killSwitchReason, variant: "destructive" })
      return
    }

    setSending(true)
    try {
      if (!isDemoMode) {
        if (!isPiBrowser() || !isPiBrowserEnvironment()) {
          toast({
            title: "Pi Browser Required for Real Remittance",
            description: "Open TEOS BankChain in Pi Browser to sign real Pi cross-border transfers via Pi SDK.",
            variant: "destructive",
          })
          return
        }
        const payRes = await piPay(parsedPi, `TEOS Remittance -> ${receiver.trim()} (${corridor.country})`, {
          country: corridor.country,
          deliveryMethod,
        })
        setRealTxHash(payRes.txid || payRes.paymentId)
        setShowConfetti(true)
        toast({
          title: "Real Pi Remittance Signed",
          description: `TxID: ${payRes.txid || payRes.paymentId}`,
        })
        return
      }

      const res = bankingStore.sendGlobalRemittance({
        country: corridor.country,
        localCurrency: corridor.currency,
        receiver: receiver.trim(),
        amountPi: parsedPi,
      })
      setReceipt(res)
      setShowConfetti(true)
      toast({
        title: "DEMO - NOT REAL MONEY: Remittance Simulated",
        description: `${res.amountPi} π -> ${res.localAmount.toLocaleString()} ${res.localCurrency} to ${res.receiver}`,
      })
    } catch (err: unknown) {
      toast({
        title: "Remittance Failed",
        description: err instanceof Error ? err.message : "Transfer could not be executed.",
        variant: "destructive",
      })
    } finally {
      setSending(false)
    }
  }

  const shareWhatsApp = (record: GlobalRemittanceRecord) => {
    const text = `TEOS Global Remittance Receipt\nTx ID: ${record.txId}\nSent: ${record.amountPi} Pi -> ${record.localAmount.toLocaleString()} ${record.localCurrency}\nRecipient: ${record.receiver} (${record.country})`
    if (typeof window !== "undefined") {
      navigator.clipboard?.writeText(text)
      toast({
        title: "Receipt Copied",
        description: "Formatted receipt copied to clipboard.",
      })
    }
  }

  if (isLoading || !isAuthenticated) {
    return (
      <AppShell>
        <div className="space-y-4">
          <Skeleton className="h-12 w-72" />
          <Skeleton className="h-64 w-full" />
        </div>
      </AppShell>
    )
  }

  return (
    <AppShell>
      <ConfettiCelebration active={showConfetti} onComplete={() => setShowConfetti(false)} />

      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight">TEOS Global Remittance</h1>
              {isDemoMode ? (
                <Badge className="bg-amber-400 text-[#0B1A3A] font-bold">DEMO - NOT REAL MONEY</Badge>
              ) : (
                <Badge className="bg-emerald-600 text-white">REAL PI SDK RAIL</Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground">
              Cross-border Pi settlement priced using live {market?.piSource || "CoinGecko API"} quotes.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="rounded-lg border bg-card px-3 py-2 text-xs">
              <span className="text-muted-foreground">Live Pi Price:</span>{" "}
              <strong className="font-mono text-[#593B8B] dark:text-[#b794f4]">
                {livePiUsd !== null ? `$${livePiUsd.toFixed(4)} USD` : "Market feed unavailable"}
              </strong>
            </div>
            <ExternalWithdrawButton defaultAsset="PI" availableBalance={availablePi} buttonLabel="External Withdraw" />
          </div>
        </div>

        {realTxHash && (
          <Card className="border-emerald-500/40 bg-emerald-500/10">
            <CardContent className="pt-5 text-xs space-y-1">
              <p className="font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" /> Real Pi Remittance Confirmed
              </p>
              <p className="font-mono break-all">TxID: {realTxHash}</p>
            </CardContent>
          </Card>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Card className="lg:col-span-7 border-[#593B8B]/25">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Globe className="w-4 h-4 text-[#593B8B]" />
                Cross-Border Corridor Calculator
              </CardTitle>
              <CardDescription>
                {liveCorridorRate !== null
                  ? `Live Rate: 1 π = ${liveCorridorRate.toLocaleString()} ${corridor.currency} · Source: ${market?.piSource}`
                  : "Live Pi/USD oracle temporarily unavailable — local fiat estimate paused."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSendRemittance} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs">Destination Country</Label>
                    <Select
                      value={selectedCountry}
                      onValueChange={(val) => setSelectedCountry(val as GlobalRemittanceRecord["country"])}
                    >
                      <SelectTrigger className="min-h-12">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {REMITTANCE_CORRIDORS.map((c) => (
                          <SelectItem key={c.country} value={c.country}>
                            [{c.flagLabel}] {c.country} ({c.currency})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs">Receiver Pi Username or Address</Label>
                    <Input
                      className="min-h-12"
                      placeholder="@pi_username or G..."
                      value={receiver}
                      onChange={(e) => setReceiver(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs">Delivery Method</Label>
                  <div className="grid grid-cols-2 gap-2">
                    {(["Instant Bank", "Cash Pickup"] as const).map((mode) => (
                      <Button
                        key={mode}
                        type="button"
                        variant={deliveryMethod === mode ? "default" : "outline"}
                        className={`min-h-12 ${deliveryMethod === mode ? "bg-[#593B8B] text-white" : ""}`}
                        onClick={() => setDeliveryMethod(mode)}
                      >
                        {mode}
                      </Button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                  <div className="space-y-1.5">
                    <Label className="text-xs">Send Amount (Pi)</Label>
                    <Input
                      type="number"
                      min="0.1"
                      step="0.1"
                      className="min-h-12 text-lg font-bold tabular-nums"
                      value={amountPi}
                      onChange={(e) => setAmountPi(e.target.value)}
                      required
                    />
                  </div>

                  <div className="rounded-xl border bg-muted/40 p-3.5 space-y-1">
                    <p className="text-xs text-muted-foreground">Live Equivalent ({corridor.currency})</p>
                    <p className="text-xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                      {convertedLocal !== null
                        ? `${convertedLocal.toLocaleString(undefined, { maximumFractionDigits: 2 })} ${corridor.currency}`
                        : "Rate Unavailable"}
                    </p>
                    <p className="text-[11px] text-muted-foreground font-mono">
                      Pi Network fee: ~0.01 π
                    </p>
                  </div>
                </div>

                <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <Zap className="w-4 h-4 text-emerald-600" />
                    <span>
                      <strong>On-Chain Pi Consensus Rail</strong> — Stellar / Pi Horizon compatible
                    </span>
                  </div>
                  <Badge className="bg-emerald-600 text-white">Verified Quotes</Badge>
                </div>

                <Button
                  type="submit"
                  disabled={sending || Boolean(telemetry?.globalKillSwitch)}
                  className="w-full min-h-12 bg-[#593B8B] hover:bg-[#492e75] text-white text-sm font-semibold"
                >
                  <Send className="w-4 h-4 mr-2" />
                  {sending
                    ? "Processing via Pi SDK..."
                    : isDemoMode
                      ? `Simulate Demo Send ${parsedPi} π`
                      : `Send ${parsedPi} π with Pi Wallet`}
                </Button>
              </form>
            </CardContent>
          </Card>

          <div className="lg:col-span-5 space-y-5">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center justify-between">
                  <span>Settlement Speed Benchmark</span>
                  <Badge variant="secondary" className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                    Pi Consensus
                  </Badge>
                </CardTitle>
                <CardDescription className="text-xs">Cross-border settlement cost comparison</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                <div className="grid grid-cols-3 font-semibold text-muted-foreground px-3 py-1">
                  <span>Provider</span>
                  <span>Protocol Fee</span>
                  <span>Speed</span>
                </div>
                <div className="grid grid-cols-3 items-center rounded-lg border-2 border-[#593B8B] bg-[#593B8B]/10 px-3 py-2.5 font-semibold">
                  <span className="text-[#593B8B] dark:text-[#c4a7f7] flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" />
                    TEOS Pi Rail
                  </span>
                  <span className="text-emerald-600 font-bold">0.01 π</span>
                  <span className="text-emerald-600">~3–5 sec</span>
                </div>
                <div className="grid grid-cols-3 items-center rounded-lg border px-3 py-2.5 text-muted-foreground">
                  <span>Legacy Remitters</span>
                  <span>$12–$15 avg</span>
                  <span>1–2 Days</span>
                </div>
                <div className="grid grid-cols-3 items-center rounded-lg border px-3 py-2.5 text-muted-foreground">
                  <span>SWIFT Bank Wire</span>
                  <span>$25–$45 avg</span>
                  <span>2–5 Days</span>
                </div>
              </CardContent>
            </Card>

            {receipt && isDemoMode && (
              <Card className="border-emerald-500/40 bg-emerald-500/5">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base flex items-center gap-2 text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="w-4 h-4" />
                    DEMO Receipt Recorded
                  </CardTitle>
                  <CardDescription className="font-mono text-xs">TX ID: {receipt.txId}</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col sm:flex-row items-center gap-4">
                  <QrSvg value={`teos://remit/${receipt.txId}/${receipt.amountPi}PI`} size={120} />
                  <div className="flex-1 space-y-2 text-xs w-full">
                    <p>
                      <strong>To:</strong> {receipt.receiver} ({receipt.country})
                    </p>
                    <p>
                      <strong>Amount:</strong> {receipt.amountPi} π <ArrowRight className="inline w-3 h-3" />{" "}
                      {receipt.localAmount.toLocaleString()} {receipt.localCurrency}
                    </p>
                    <Button
                      size="sm"
                      variant="outline"
                      className="w-full min-h-11 bg-background"
                      onClick={() => shareWhatsApp(receipt)}
                    >
                      <Share2 className="w-3.5 h-3.5 mr-1.5" />
                      Copy Receipt
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        {/* Remittance History */}
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle className="text-base">Remittance History</CardTitle>
                <CardDescription>
                  {isDemoMode
                    ? "Demo Mode simulated remittance history"
                    : "Verified on-chain remittances appear after Pi SDK execution"}
                </CardDescription>
              </div>
              {isDemoMode && (
                <div className="flex flex-wrap items-center gap-2">
                  <Filter className="w-4 h-4 text-muted-foreground" />
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="w-36 h-10">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Statuses</SelectItem>
                      <SelectItem value="completed">Delivered</SelectItem>
                      <SelectItem value="pending">Pending</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select value={historyFilter} onValueChange={setHistoryFilter}>
                    <SelectTrigger className="w-44 h-10">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Countries</SelectItem>
                      {REMITTANCE_CORRIDORS.map((c) => (
                        <SelectItem key={c.country} value={c.country}>
                          {c.country} ({c.currency})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {filteredHistory.length === 0 ? (
              <div className="rounded-lg border border-dashed p-6 text-center text-xs text-muted-foreground">
                No remittance records yet. Connect Pi Wallet inside Pi Browser to send real Pi transfers.
              </div>
            ) : (
              filteredHistory.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3.5 text-xs"
                >
                  <div className="space-y-0.5">
                    <p className="font-semibold text-sm">
                      {item.country} · {item.receiver}
                    </p>
                    <p className="text-muted-foreground font-mono">
                      {item.txId} · {(item.durationMs / 1000).toFixed(2)}s · {new Date(item.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right tabular-nums">
                      <p className="font-bold">
                        {item.amountPi} π -&gt; {item.localAmount.toLocaleString()} {item.localCurrency}
                      </p>
                      <p className="text-muted-foreground">Demo Fee: ${item.feeUsd}</p>
                    </div>
                    <Badge
                      className={
                        item.status === "completed"
                          ? "bg-emerald-600 text-white capitalize"
                          : item.status === "pending"
                            ? "bg-amber-500 text-white capitalize"
                            : "bg-destructive text-white capitalize"
                      }
                    >
                      {item.status === "pending" && <Clock className="w-3 h-3 mr-1" />}
                      {item.status}
                    </Badge>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <FinancialDisclaimer />
      </div>
    </AppShell>
  )
}
