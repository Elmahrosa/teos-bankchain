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

export function RemittanceView() {
  const { isAuthenticated, isLoading } = useAuth()
  const router = useRouter()
  const { toast } = useToast()
  const state = useBankingStore()

  const [selectedCountry, setSelectedCountry] = useState<GlobalRemittanceRecord["country"]>("Egypt")
  const [receiver, setReceiver] = useState("@cairo_pioneer")
  const [amountPi, setAmountPi] = useState("10")
  const [sending, setSending] = useState(false)
  const [receipt, setReceipt] = useState<GlobalRemittanceRecord | null>(null)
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

  const liveRate = bankingStore.getRemittanceRate(corridor.currency)
  const idrRate = bankingStore.getRemittanceRate("IDR")
  const parsedPi = Number.parseFloat(amountPi) || 0
  const convertedLocal = parsedPi * liveRate

  const filteredHistory = useMemo(() => {
    return state.remittancesV2.filter((r) => {
      const countryOk = historyFilter === "all" || r.country === historyFilter
      const statusOk = statusFilter === "all" || r.status === statusFilter
      return countryOk && statusOk
    })
  }, [state.remittancesV2, historyFilter, statusFilter])

  const handleSendRemittance = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!Number.isFinite(parsedPi) || parsedPi <= 0 || !receiver.trim()) return

    setSending(true)
    try {
      await new Promise((r) => setTimeout(r, 950))
      const res = bankingStore.sendGlobalRemittance({
        country: corridor.country,
        localCurrency: corridor.currency,
        receiver: receiver.trim(),
        amountPi: parsedPi,
      })
      setReceipt(res)
      setShowConfetti(true)
      toast({
        title: `Delivered in ${(res.durationMs / 1000).toFixed(2)}s!`,
        description: `${res.amountPi} π → ${res.localAmount.toLocaleString()} ${res.localCurrency} to ${res.receiver}`,
      })
    } catch (err: any) {
      toast({ title: "Remittance Failed", description: err.message, variant: "destructive" })
    } finally {
      setSending(false)
    }
  }

  const shareWhatsApp = (record: GlobalRemittanceRecord) => {
    const text = `TEOS Global Remittance Receipt\nTx ID: ${record.txId}\nSent: ${record.amountPi} Pi -> ${record.localAmount.toLocaleString()} ${record.localCurrency}\nRecipient: ${record.receiver} (${record.country})\nFee: $${record.feeUsd} (99.9% savings) | Settled in ${(record.durationMs / 1000).toFixed(2)}s`
    const url = `https://wa.me/?text=${encodeURIComponent(text)}`
    if (typeof window !== "undefined") {
      navigator.clipboard?.writeText(text)
      toast({
        title: "WhatsApp Receipt Ready",
        description: `Copied & formatted share link (${url.slice(0, 38)}...)`,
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
              <Badge className="bg-emerald-600 text-white">Settled in &lt; 2.4s</Badge>
              <Badge className="bg-amber-500 text-slate-950 font-semibold">First Remittance FREE (0 Pi Fee)</Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              Send Pi to Egypt, UAE, USA, Indonesia, Nigeria, Philippines, or Vietnam — Cash Pickup or Instant Bank.
            </p>
          </div>
          <div className="rounded-lg border bg-card px-3 py-2 text-xs">
            <span className="text-muted-foreground">Live Base Reference:</span>{" "}
            <strong className="font-mono text-[#593B8B] dark:text-[#b794f4]">
              1 Pi = {idrRate.toLocaleString()} IDR
            </strong>
          </div>
        </div>

        {/* Calculator + Send Flow */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Card className="lg:col-span-7 border-[#593B8B]/25">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Globe className="w-4 h-4 text-[#593B8B]" />
                Instant Cross-Border Corridor Calculator
              </CardTitle>
              <CardDescription>
                Live Corridor Rate: 1 π = {liveRate.toLocaleString()} {corridor.currency} · TEOS Bridge Fee: $0.01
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
                      <SelectTrigger className="h-11">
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
                    <Label className="text-xs">Receiver Pi Username or Phone</Label>
                    <Input
                      className="h-11"
                      placeholder="@pi_username or +20 10..."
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
                        className={deliveryMethod === mode ? "bg-[#593B8B] text-white" : ""}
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
                      className="h-12 text-lg font-bold tabular-nums"
                      value={amountPi}
                      onChange={(e) => setAmountPi(e.target.value)}
                      required
                    />
                  </div>

                  <div className="rounded-xl border bg-muted/40 p-3.5 space-y-1">
                    <p className="text-xs text-muted-foreground">Recipient Receives Instantly ({corridor.currency})</p>
                    <p className="text-xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                      {convertedLocal.toLocaleString(undefined, { maximumFractionDigits: 2 })} {corridor.currency}
                    </p>
                    <p className="text-[11px] text-muted-foreground font-mono">
                      1 π = {liveRate.toLocaleString()} {corridor.currency} · ETA &lt; 2.4s
                    </p>
                  </div>
                </div>

                {/* Review Fee Bar */}
                <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <Zap className="w-4 h-4 text-emerald-600" />
                    <span>
                      <strong>Review Fee:</strong> $0.01 USD flat Pi consensus rail
                    </span>
                  </div>
                  <Badge className="bg-emerald-600 text-white">99.9% Savings vs Legacy Banks</Badge>
                </div>

                <Button
                  type="submit"
                  disabled={sending}
                  className="w-full min-h-12 bg-[#593B8B] hover:bg-[#492e75] text-white text-sm font-semibold"
                >
                  <Send className="w-4 h-4 mr-2" />
                  {sending ? "Settling via Pi Mainnet Rail..." : `Send ${parsedPi} π with Pi Wallet`}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Fee Comparison Table + Success QR Receipt */}
          <div className="lg:col-span-5 space-y-5">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center justify-between">
                  <span>Fee Comparison Table</span>
                  <Badge variant="secondary" className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                    99.9% Savings
                  </Badge>
                </CardTitle>
                <CardDescription className="text-xs">Cross-border settlement cost &amp; speed benchmark</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                <div className="grid grid-cols-3 font-semibold text-muted-foreground px-3 py-1">
                  <span>Provider</span>
                  <span>Fee (USD)</span>
                  <span>Settlement Speed</span>
                </div>
                <div className="grid grid-cols-3 items-center rounded-lg border-2 border-[#593B8B] bg-[#593B8B]/10 px-3 py-2.5 font-semibold">
                  <span className="text-[#593B8B] dark:text-[#c4a7f7] flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" />
                    TEOS Pi Rail
                  </span>
                  <span className="text-emerald-600 font-bold">$0.01</span>
                  <span className="text-emerald-600">&lt; 2.4 sec</span>
                </div>
                <div className="grid grid-cols-3 items-center rounded-lg border px-3 py-2.5 text-muted-foreground">
                  <span>Western Union</span>
                  <span>$12.50</span>
                  <span>1–2 Days</span>
                </div>
                <div className="grid grid-cols-3 items-center rounded-lg border px-3 py-2.5 text-muted-foreground">
                  <span>SWIFT Bank Wire</span>
                  <span>$25.00</span>
                  <span>2–5 Days</span>
                </div>
              </CardContent>
            </Card>

            {receipt && (
              <Card className="border-emerald-500/40 bg-emerald-500/5">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base flex items-center gap-2 text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="w-4 h-4" />
                    Remittance Delivered in {(receipt.durationMs / 1000).toFixed(2)}s!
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
                    <p className="text-muted-foreground">Fee: ${receipt.feeUsd} · Zero-Knowledge Audited</p>
                    <Button
                      size="sm"
                      variant="outline"
                      className="w-full min-h-10 bg-background"
                      onClick={() => shareWhatsApp(receipt)}
                    >
                      <Share2 className="w-3.5 h-3.5 mr-1.5" />
                      Share Receipt to WhatsApp
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        {/* Filterable Remittance History */}
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle className="text-base">Remittance History</CardTitle>
                <CardDescription>Filter instant cross-border Pi settlements by destination country</CardDescription>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Filter className="w-4 h-4 text-muted-foreground" />
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-36 h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="completed">Delivered</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={historyFilter} onValueChange={setHistoryFilter}>
                  <SelectTrigger className="w-44 h-9">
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
            </div>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {filteredHistory.map((item) => (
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
                      {item.amountPi} π → {item.localAmount.toLocaleString()} {item.localCurrency}
                    </p>
                    <p className="text-muted-foreground">Fee: ${item.feeUsd}</p>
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
            ))}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  )
}
