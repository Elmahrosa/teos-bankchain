"use client"

import type React from "react"
import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/contexts/auth-context"
import { AppShell } from "@/components/app-shell"
import { bankingStore, convertToEGP, FX_RATES, useBankingStore } from "@/lib/banking-store"
import type { Currency } from "@/lib/wallet"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  ArrowUpRight,
  ArrowDownLeft,
  Eye,
  EyeOff,
  Send,
  ArrowLeftRight,
  CreditCard,
  CheckCircle2,
  Languages,
  Snowflake,
  Copy,
  ShieldCheck,
  Wallet as WalletIcon,
} from "lucide-react"
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { useToast } from "@/hooks/use-toast"

export function ClientDashboardView() {
  const { isAuthenticated, isLoading, user } = useAuth()
  const router = useRouter()
  const { toast } = useToast()
  const state = useBankingStore()

  const [balanceVisible, setBalanceVisible] = useState(true)
  const [displayCurrency, setDisplayCurrency] = useState<"EGP" | "USD" | "PI">("EGP")
  const [language, setLanguage] = useState<"en" | "ar">("en")
  const [cardRevealed, setCardRevealed] = useState(false)
  const [transferOpen, setTransferOpen] = useState(false)
  const [transferForm, setTransferForm] = useState({
    currency: "EGP" as Currency,
    amount: "",
    recipient: "",
    note: "",
  })

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/login")
    }
  }, [isAuthenticated, isLoading, router])

  useEffect(() => {
    if (user && user.role !== "individual" && user.role !== "business") {
      router.push("/dashboard")
    }
  }, [user, router])

  const totalEGP = useMemo(() => {
    return state.wallets.reduce((sum, w) => sum + convertToEGP(w.balance, w.currency), 0)
  }, [state.wallets])

  const portfolioDisplayValue = useMemo(() => {
    if (displayCurrency === "EGP") return totalEGP
    const rate = FX_RATES[`EGP/${displayCurrency}`] || 1
    return totalEGP * rate
  }, [totalEGP, displayCurrency])

  const cashflowSeries = useMemo(() => {
    const base = Math.round(totalEGP * 0.86)
    return [
      { day: "Mon", inflow: Math.round(base * 0.05), balance: Math.round(base * 0.91) },
      { day: "Tue", inflow: Math.round(base * 0.03), balance: Math.round(base * 0.93) },
      { day: "Wed", inflow: Math.round(base * 0.07), balance: Math.round(base * 0.96) },
      { day: "Thu", inflow: Math.round(base * 0.02), balance: Math.round(base * 0.95) },
      { day: "Fri", inflow: Math.round(base * 0.08), balance: Math.round(base * 0.99) },
      { day: "Sat", inflow: Math.round(base * 0.04), balance: Math.round(totalEGP * 0.98) },
      { day: "Sun", inflow: Math.round(base * 0.06), balance: Math.round(totalEGP) },
    ]
  }, [totalEGP])

  const handleCopyCard = () => {
    navigator.clipboard?.writeText(state.virtualCard.fullNumber.replace(/\s+/g, ""))
    toast({ title: "Card number copied", description: "Virtual TEOS debit number copied to clipboard." })
  }

  const handleToggleFreeze = () => {
    bankingStore.toggleCardFreeze()
    const nextStatus = state.virtualCard.status === "active" ? "frozen" : "active"
    toast({
      title: nextStatus === "frozen" ? "Card Frozen" : "Card Activated",
      description:
        nextStatus === "frozen"
          ? "Your virtual debit card is temporarily locked."
          : "Your virtual debit card is active for payments.",
    })
  }

  const handleTransferSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const amount = Number.parseFloat(transferForm.amount)
    if (!Number.isFinite(amount) || amount <= 0) return

    try {
      const txn = bankingStore.submitTransaction({
        type: "transfer",
        amount,
        currency: transferForm.currency,
        description: transferForm.note.trim() || `Transfer to ${transferForm.recipient}`,
        counterparty: transferForm.recipient,
        rail: transferForm.currency === "PI" ? "pi_network" : "bank_transfer",
        userId: user?.id,
        userEmail: user?.email,
        userRole: user?.role,
      })

      toast({
        title: txn.status === "completed" ? "Transfer Completed" : "Transfer Submitted",
        description:
          txn.status === "completed"
            ? `${amount.toLocaleString()} ${transferForm.currency} sent to ${transferForm.recipient}.`
            : `Pending ${txn.approvalTier.replace("_", " ")} compliance approval.`,
      })
      setTransferOpen(false)
      setTransferForm({ currency: "EGP", amount: "", recipient: "", note: "" })
    } catch (err: any) {
      toast({ title: "Transfer failed", description: err.message, variant: "destructive" })
    }
  }

  const labels = {
    en: {
      welcome: "Welcome back",
      overview: "Unified multi-currency treasury and Pi Network portfolio",
      totalBalance: "Consolidated Net Worth",
      deposit: "Deposit",
      withdraw: "Withdraw",
      send: "Send Transfer",
      swap: "FX Swap",
      cashflow: "7-Day Liquidity Curve",
      recentTransactions: "Recent Transactions",
      latestActivity: "Real-time ledger activity across all wallets",
      viewAll: "View All",
      accountStatus: "Security & Verification",
      virtualCard: "Virtual TEOS Debit",
    },
    ar: {
      welcome: "مرحبا بعودتك",
      overview: "محفظة العملات المتعددة وشبكة Pi الموحدة",
      totalBalance: "إجمالي صافي الأرصدة",
      deposit: "إيداع",
      withdraw: "سحب",
      send: "تحويل فوري",
      swap: "تحويل عملات",
      cashflow: "منحنى السيولة لـ 7 أيام",
      recentTransactions: "المعاملات الأخيرة",
      latestActivity: "أحدث حركات السجل المالي",
      viewAll: "عرض الكل",
      accountStatus: "الأمان والتحقق",
      virtualCard: "بطاقة TEOS الافتراضية",
    },
  }

  const t = labels[language]

  if (isLoading || !isAuthenticated) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    )
  }

  return (
    <AppShell>
      <div className="space-y-6" dir={language === "ar" ? "rtl" : "ltr"}>
        {/* Top Row */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold tracking-tight">
              {t.welcome}, {user?.name}
            </h1>
            <p className="text-sm text-muted-foreground">{t.overview}</p>
          </div>
          <div className="flex items-center gap-2">
            <Select value={displayCurrency} onValueChange={(v) => setDisplayCurrency(v as "EGP" | "USD" | "PI")}>
              <SelectTrigger className="w-24 h-9 bg-card">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="EGP">EGP</SelectItem>
                <SelectItem value="USD">USD</SelectItem>
                <SelectItem value="PI">PI (π)</SelectItem>
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              size="icon"
              className="h-9 w-9 bg-card"
              onClick={() => setLanguage(language === "en" ? "ar" : "en")}
              title={language === "en" ? "التبديل إلى العربية" : "Switch to English"}
            >
              <Languages className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Hero Balance + Virtual Card Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Card className="lg:col-span-7 border-primary/20 bg-gradient-to-br from-primary/10 via-card to-card">
            <CardContent className="pt-6 pb-6 space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-xs font-medium text-muted-foreground">{t.totalBalance}</p>
                  <div className="flex items-center gap-2">
                    <p className="text-3xl sm:text-4xl font-bold tracking-tight tabular-nums">
                      {balanceVisible
                        ? `${portfolioDisplayValue.toLocaleString(undefined, { maximumFractionDigits: 2 })} ${displayCurrency}`
                        : "••••••••"}
                    </p>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => setBalanceVisible(!balanceVisible)}
                      aria-label={balanceVisible ? "Hide balance" : "Show balance"}
                    >
                      {balanceVisible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                  </div>
                </div>
                <Badge variant="secondary" className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="w-3 h-3 mr-1" />
                  KYC Verified
                </Badge>
              </div>

              {/* Per-Wallet Mini Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2">
                {state.wallets.slice(0, 4).map((w) => (
                  <div key={w.id} className="rounded-lg border bg-background/70 px-3 py-2">
                    <p className="text-[11px] font-medium text-muted-foreground">{w.currency}</p>
                    <p className="text-sm font-bold tabular-nums mt-0.5">
                      {balanceVisible ? w.balance.toLocaleString(undefined, { maximumFractionDigits: 2 }) : "••••"}
                    </p>
                  </div>
                ))}
              </div>

              {/* Quick Actions */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                <Button onClick={() => router.push("/deposit")} className="h-10 whitespace-nowrap">
                  <ArrowDownLeft className="w-4 h-4 mr-1.5" />
                  {t.deposit}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setTransferOpen(true)}
                  className="h-10 bg-background whitespace-nowrap"
                >
                  <Send className="w-4 h-4 mr-1.5" />
                  {t.send}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => router.push("/wallets")}
                  className="h-10 bg-background whitespace-nowrap"
                >
                  <ArrowLeftRight className="w-4 h-4 mr-1.5" />
                  {t.swap}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => router.push("/withdraw")}
                  className="h-10 bg-background whitespace-nowrap"
                >
                  <ArrowUpRight className="w-4 h-4 mr-1.5" />
                  {t.withdraw}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Virtual Debit Card */}
          <Card className="lg:col-span-5 flex flex-col justify-between bg-slate-900 text-slate-50 border-slate-800">
            <CardContent className="pt-6 pb-6 flex flex-col justify-between h-full space-y-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CreditCard className="h-5 w-5 text-amber-400" />
                  <span className="text-sm font-semibold">{t.virtualCard}</span>
                </div>
                <Badge
                  variant={state.virtualCard.status === "active" ? "secondary" : "destructive"}
                  className={
                    state.virtualCard.status === "active"
                      ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/30"
                      : ""
                  }
                >
                  {state.virtualCard.status === "active" ? "Active" : "Frozen"}
                </Badge>
              </div>

              <div className="space-y-1">
                <p className="text-xs text-slate-400">Card Number</p>
                <p className="text-xl font-mono tracking-wider tabular-nums">
                  {cardRevealed ? state.virtualCard.fullNumber : state.virtualCard.maskedNumber}
                </p>
                <div className="flex items-center gap-6 text-xs text-slate-300 pt-2">
                  <span>EXP {state.virtualCard.expiry}</span>
                  <span>CVV {cardRevealed ? state.virtualCard.cvv : "•••"}</span>
                  <span>
                    Limit {state.virtualCard.dailyLimit.toLocaleString()} {state.virtualCard.currency}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  className="flex-1 bg-slate-800 text-slate-100 hover:bg-slate-700"
                  onClick={() => setCardRevealed((v) => !v)}
                >
                  {cardRevealed ? <EyeOff className="h-3.5 w-3.5 mr-1.5" /> : <Eye className="h-3.5 w-3.5 mr-1.5" />}
                  {cardRevealed ? "Hide" : "Reveal"}
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  className="bg-slate-800 text-slate-100 hover:bg-slate-700"
                  onClick={handleCopyCard}
                  aria-label="Copy card number"
                >
                  <Copy className="h-3.5 w-3.5" />
                </Button>
                <Button
                  size="sm"
                  variant={state.virtualCard.status === "active" ? "destructive" : "default"}
                  className="flex-1"
                  onClick={handleToggleFreeze}
                >
                  <Snowflake className="h-3.5 w-3.5 mr-1.5" />
                  {state.virtualCard.status === "active" ? "Freeze" : "Unfreeze"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Analytics Chart + Security Status */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Card className="lg:col-span-7">
            <CardHeader>
              <CardTitle className="text-base">{t.cashflow}</CardTitle>
              <CardDescription>Consolidated liquidity curve (EGP equivalent)</CardDescription>
            </CardHeader>
            <CardContent className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={cashflowSeries} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="teosLiquidity" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.32} />
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="day" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
                  <YAxis
                    tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                    tick={{ fontSize: 12 }}
                    stroke="hsl(var(--muted-foreground))"
                    width={48}
                  />
                  <Tooltip
                    formatter={(val: number) => [`${val.toLocaleString()} EGP`, "Portfolio Value"]}
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      borderColor: "hsl(var(--border))",
                      borderRadius: "8px",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="balance"
                    stroke="hsl(var(--primary))"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#teosLiquidity)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card className="lg:col-span-5">
            <CardHeader>
              <CardTitle className="text-base">{t.accountStatus}</CardTitle>
              <CardDescription>Synced with account security preferences</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center gap-3">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <div>
                    <p className="text-sm font-medium">Identity &amp; KYC</p>
                    <p className="text-xs text-muted-foreground">Egyptian National ID &amp; Pi KYC</p>
                  </div>
                </div>
                <Badge variant="secondary" className="bg-emerald-500/10 text-emerald-600">
                  Verified
                </Badge>
              </div>

              <div className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <div>
                    <p className="text-sm font-medium">Two-Factor Auth</p>
                    <p className="text-xs text-muted-foreground">Session &amp; high-value MFA guard</p>
                  </div>
                </div>
                <Badge variant="secondary">
                  {state.preferences.twoFactorEnabled ? "Enabled" : "Disabled"}
                </Badge>
              </div>

              <div className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center gap-3">
                  <WalletIcon className="w-4 h-4 text-primary" />
                  <div>
                    <p className="text-sm font-medium">Pi Network Bridge</p>
                    <p className="text-xs text-muted-foreground">Mainnet non-custodial rails</p>
                  </div>
                </div>
                <Badge variant="secondary" className="bg-primary/10 text-primary">
                  Connected
                </Badge>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Recent Transactions */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base">{t.recentTransactions}</CardTitle>
                <CardDescription>{t.latestActivity}</CardDescription>
              </div>
              <Button variant="ghost" size="sm" onClick={() => router.push("/transactions")}>
                {t.viewAll}
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {state.transactions.slice(0, 5).map((tx) => {
              const isCredit = tx.type === "deposit"
              return (
                <div key={tx.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                        isCredit ? "bg-emerald-500/10" : "bg-primary/10"
                      }`}
                    >
                      {isCredit ? (
                        <ArrowDownLeft className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <ArrowUpRight className="w-4 h-4 text-primary" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{tx.description}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(tx.createdAt).toLocaleDateString()} · {tx.reference}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0 ml-3">
                    <p
                      className={`text-sm font-bold tabular-nums ${
                        isCredit ? "text-emerald-600 dark:text-emerald-400" : "text-foreground"
                      }`}
                    >
                      {isCredit ? "+" : "-"}
                      {tx.amount.toLocaleString()} {tx.currency}
                    </p>
                    <Badge variant="outline" className="mt-1 text-[10px] capitalize">
                      {tx.status}
                    </Badge>
                  </div>
                </div>
              )
            })}
          </CardContent>
        </Card>
      </div>

      {/* Quick Send Transfer Dialog */}
      <Dialog open={transferOpen} onOpenChange={setTransferOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Instant Transfer</DialogTitle>
            <DialogDescription>Send funds across bank rails or Pi Network addresses</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleTransferSubmit} className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Currency</Label>
                <Select
                  value={transferForm.currency}
                  onValueChange={(v) => setTransferForm((f) => ({ ...f, currency: v as Currency }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="EGP">EGP</SelectItem>
                    <SelectItem value="USD">USD</SelectItem>
                    <SelectItem value="SAR">SAR</SelectItem>
                    <SelectItem value="PI">PI (π)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Amount</Label>
                <Input
                  type="number"
                  min="0.01"
                  step="0.01"
                  required
                  placeholder="0.00"
                  value={transferForm.amount}
                  onChange={(e) => setTransferForm((f) => ({ ...f, amount: e.target.value }))}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Recipient IBAN / Pi Handle</Label>
              <Input
                required
                placeholder="e.g., EG380019... or @pi_user"
                value={transferForm.recipient}
                onChange={(e) => setTransferForm((f) => ({ ...f, recipient: e.target.value }))}
              />
            </div>

            <div className="space-y-1.5">
              <Label>Reference Note</Label>
              <Input
                placeholder="Invoice or transfer memo"
                value={transferForm.note}
                onChange={(e) => setTransferForm((f) => ({ ...f, note: e.target.value }))}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setTransferOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Send Funds</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </AppShell>
  )
}
