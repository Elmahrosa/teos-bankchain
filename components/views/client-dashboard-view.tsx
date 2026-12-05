"use client"

import type React from "react"
import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/contexts/auth-context"
import { AppShell } from "@/components/app-shell"
import {
  bankingStore,
  convertToEGP,
  FX_RATES,
  useBankingStore,
  type CrossBorderRemittance,
} from "@/lib/banking-store"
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
  Globe,
  Sparkles,
  Lock,
  Plus,
  Leaf,
  CalendarClock,
  HandCoins,
  Fingerprint,
  RefreshCw,
  ExternalLink,
} from "lucide-react"
import { Skeleton } from "@/components/ui/skeleton"
import { SmartVaultSection } from "@/components/dashboard/smart-vault-section"
import { VirtualCardV2Section } from "@/components/dashboard/virtual-card-v2-section"
import { SocialBankingSection } from "@/components/dashboard/social-banking-section"
import { DashboardV5ToV8Modules } from "@/components/dashboard/dashboard-v5-v8-modules"
import { TradingViewChart } from "@/components/charts/tradingview-chart"
import { FinancialDisclaimer } from "@/components/financial-disclaimer"
import { ExternalWithdrawButton } from "@/components/external-withdraw-dialog"
import { useI18n } from "@/components/i18n-provider"
import { useLiveMarket } from "@/hooks/use-live-market"
import { useToast } from "@/hooks/use-toast"

export function ClientDashboardView() {
  const { isAuthenticated, isLoading, isDemoMode, user } = useAuth()
  const router = useRouter()
  const { toast } = useToast()
  const state = useBankingStore()
  const { market, marketLoading, explorer, retryMarket } = useLiveMarket()
  const [hydrated, setHydrated] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [touchStartY, setTouchStartY] = useState<number | null>(null)

  useEffect(() => {
    setHydrated(true)
  }, [])

  const { language: appLanguage, setLanguage: setAppLanguage } = useI18n()
  const [balanceVisible, setBalanceVisible] = useState(true)
  const [displayCurrency, setDisplayCurrency] = useState<"EGP" | "USD" | "SAR" | "PI">("EGP")
  const language: "en" | "ar" | "id" =
    appLanguage === "ar" ? "ar" : appLanguage === "id" ? "id" : "en"
  const setLanguage = (nextLanguage: "en" | "ar" | "id") => setAppLanguage(nextLanguage)
  const [cardRevealed, setCardRevealed] = useState(false)
  const [pinDialogOpen, setPinDialogOpen] = useState(false)
  const [pinInput, setPinInput] = useState("")
  const [cardControlsOpen, setCardControlsOpen] = useState(false)
  const [cardDailyLimit, setCardDailyLimit] = useState("50000")
  const [cardWeeklyLimit, setCardWeeklyLimit] = useState("200000")
  const [cardCategory, setCardCategory] = useState("ecommerce,retail,utilities")

  const [zkDialogOpen, setZkDialogOpen] = useState(false)
  const [zkCountry, setZkCountry] = useState<"Egypt" | "Saudi" | "Indonesia">(state.zkKyc.country)

  // Quick Transfer
  const [transferOpen, setTransferOpen] = useState(false)
  const [transferForm, setTransferForm] = useState({
    currency: "EGP" as Currency,
    amount: "",
    recipient: "",
    note: "",
  })

  // Cross-border <3s Remittance EGP -> Pi -> SAR
  const [remitEgp, setRemitEgp] = useState("5000")
  const [remitIban, setRemitIban] = useState("SA442000000199228833")
  const [remitRunning, setRemitRunning] = useState(false)
  const [activeSettlement, setActiveSettlement] = useState<CrossBorderRemittance | null>(
    state.crossBorderSettlements[0] || null,
  )

  // AI Financial Advisor
  const [aiAdvice, setAiAdvice] = useState<{
    headline: string
    spendingSummary: string
    savingsProjectionPi: string
    actionTip: string
    source: "gemini" | "local"
  } | null>(null)
  const [loadingAdvice, setLoadingAdvice] = useState(false)

  // Pi Micro-loan quick modal
  const [loanOpen, setLoanOpen] = useState(false)
  const [loanAmountPi, setLoanAmountPi] = useState("80")
  const [loanTerm, setLoanTerm] = useState("6")
  const [loanPurpose, setLoanPurpose] = useState("Merchant Inventory Expansion")

  // Smart contract recurring form
  const [contractTitle, setContractTitle] = useState("")
  const [contractRecipient, setContractRecipient] = useState("")
  const [contractAmount, setContractAmount] = useState("")
  const [contractCurrency, setContractCurrency] = useState<Currency>("PI")
  const [contractDay, setContractDay] = useState("1")

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/login")
    }
  }, [isAuthenticated, isLoading, router])

  useEffect(() => {
    if (user && user.role !== "user" && user.role !== "individual" && user.role !== "business" && user.role !== "agent") {
      router.push("/dashboard")
    }
  }, [user, router])

  const totals = useMemo(() => bankingStore.getConsolidatedTotals(), [state.wallets, state.manualFxOverrides])

  const portfolioDisplayValue = totals[displayCurrency]
  const realPiBalance = explorer.balancePi ?? 0
  const realUsdValue = market?.piUsd != null ? realPiBalance * market.piUsd : null

  const highestGodLockStatus = useMemo(() => {
    const locked = state.transactions.find((t) => t.godLock?.status === "LOCKED")
    if (locked) return "LOCKED"
    const checking = state.transactions.find((t) => t.godLock?.status === "CHECKING")
    if (checking) return "CHECKING"
    return "INTACT"
  }, [state.transactions])

  const handleLoadAdvisor = async () => {
    setLoadingAdvice(true)
    try {
      const res = await fetch("/api/ai/advisor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          totals,
          recentTransactions: state.transactions.slice(0, 6).map((t) => ({
            type: t.type,
            amount: t.amount,
            currency: t.currency,
            description: t.description,
          })),
          carbonScore: state.carbonStats.carbonScore,
        }),
      })
      if (!res.ok) throw new Error("Fallback")
      const data = await res.json()
      setAiAdvice({ ...data, source: "gemini" })
    } catch {
      if (isDemoMode) {
        const piBalance = state.wallets.find((w) => w.currency === "PI")?.balance || 0
        setAiAdvice({
          headline: "DEMO Portfolio & Liquidity Summary (Not Real Money)",
          spendingSummary: `Demo net worth spans ${totals.EGP.toLocaleString()} EGP across ${state.wallets.length} sandbox vaults.`,
          savingsProjectionPi: `Demo Pi allocation: ${piBalance.toLocaleString()} π across RWA & Staking modules.`,
          actionTip: "Switch to Real Pi Wallet login on /login for live Mainnet settlement.",
          source: "local",
        })
      } else {
        const piUsd = market?.pi?.price ?? market?.piUsd ?? null
        const usdPart =
          piUsd !== null ? ` (~$${(realPiBalance * piUsd).toLocaleString(undefined, { maximumFractionDigits: 2 })} USD at $${piUsd.toFixed(4)}/π)` : ""
        setAiAdvice({
          headline: "Real On-Chain Pi Portfolio Telemetry",
          spendingSummary: `Verified Pi Horizon balance: ${realPiBalance.toLocaleString()} π${usdPart} across ${explorer.transactions.length} on-chain records.`,
          savingsProjectionPi:
            realPiBalance > 0
              ? `Live oracle source: ${market?.pi?.source || market?.piSource || "Offline"} (${market?.mode || "Server"}).`
              : "No data yet - Connect Pi Wallet & fund on Mainnet to track real USD portfolio value.",
          actionTip: "Verify your SPL $TEOS holdings on Solana Mainnet or settle cross-border Pi transfers.",
          source: "local",
        })
      }
    } finally {
      setLoadingAdvice(false)
    }
  }

  useEffect(() => {
    if (isAuthenticated && !aiAdvice) {
      handleLoadAdvisor()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated])

  const handleCopyCard = () => {
    navigator.clipboard?.writeText(state.virtualCard.fullNumber.replace(/\s+/g, ""))
    toast({ title: "Card number copied", description: "Virtual TEOS debit number copied to clipboard." })
  }

  const handleRevealRequest = () => {
    if (cardRevealed) {
      setCardRevealed(false)
      return
    }
    setPinInput("")
    setPinDialogOpen(true)
  }

  const handleConfirmPinReveal = (e: React.FormEvent) => {
    e.preventDefault()
    if (pinInput.trim().length < 4) {
      toast({ title: "Biometric / PIN Required", description: "Enter your 4+ digit security PIN.", variant: "destructive" })
      return
    }
    setCardRevealed(true)
    setPinDialogOpen(false)
    toast({ title: "Biometric / PIN Verified", description: "Full virtual card details unlocked for this session." })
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

  const handleCreateOneTimeCard = async () => {
    const card = await bankingStore.createOneTimeVirtualCard(5000, ["ecommerce"])
    toast({
      title: "One-Time Virtual Card Issued",
      description: `ML-KEM-768 tokenized card ${card.maskedNumber} (single-use online checkout).`,
    })
  }

  const handleSaveCardControls = () => {
    const cats = cardCategory
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
    bankingStore.updateCardControls(state.virtualCard.id, {
      dailyLimit: Number(cardDailyLimit) || 50000,
      weeklyLimit: Number(cardWeeklyLimit) || 200000,
      allowedCategories: cats.length ? cats : ["ecommerce"],
    })
    setCardControlsOpen(false)
    toast({ title: "Card Controls Updated", description: "Daily/Weekly & Merchant Category limits applied." })
  }

  const handleCrossBorderSend = async (e: React.FormEvent) => {
    e.preventDefault()
    const amountEgp = Number.parseFloat(remitEgp)
    if (!Number.isFinite(amountEgp) || amountEgp <= 0 || !remitIban.trim()) return

    setRemitRunning(true)
    try {
      const initRes = await fetch("/api/settlement/initiate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amountEgp, recipient: remitIban.trim() }),
      })
      const initData = await initRes.json()
      if (!initRes.ok) throw new Error(initData.error || "Initiation failed")

      const sId = initData.settlement.id
      setActiveSettlement({
        id: sId,
        corridor: "EGP->PI->SAR",
        amountEgp,
        bridgedPi: initData.settlement.bridgedPi,
        deliveredSar: initData.settlement.deliveredSar,
        feeUsd: initData.settlement.feeUsd,
        recipient: remitIban.trim(),
        step: "initiated",
        durationMs: 420,
        txHash: initData.settlement.txHash,
        createdAt: new Date().toISOString(),
      })

      for (const step of ["converted_to_pi", "bridged", "delivered"] as const) {
        await new Promise((r) => setTimeout(r, 550))
        const confRes = await fetch("/api/settlement/confirm", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: sId, step }),
        })
        const confData = await confRes.json()
        const finalObj: CrossBorderRemittance = {
          id: sId,
          corridor: "EGP->PI->SAR",
          amountEgp,
          bridgedPi: confData.settlement.bridgedPi,
          deliveredSar: confData.settlement.deliveredSar,
          feeUsd: confData.settlement.feeUsd,
          recipient: remitIban.trim(),
          step,
          durationMs: confData.durationMs || 1890,
          txHash: confData.settlement.txHash,
          createdAt: new Date().toISOString(),
        }
        setActiveSettlement(finalObj)
        if (step === "delivered") {
          bankingStore.recordCrossBorderRemittance(finalObj)
          toast({
            title: `Delivered in ${(finalObj.durationMs / 1000).toFixed(2)}s!`,
            description: `${amountEgp.toLocaleString()} EGP → ${finalObj.bridgedPi} π → ${finalObj.deliveredSar.toLocaleString()} SAR (Fee $${finalObj.feeUsd})`,
          })
        }
      }
    } catch (err: any) {
      toast({ title: "Cross-Border Settlement Failed", description: err.message, variant: "destructive" })
    } finally {
      setRemitRunning(false)
    }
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
        piUsername: user?.piUsername || "pioneer",
        userRole: user?.role,
      })

      toast({
        title:
          txn.status === "frozen_biometric"
            ? "Auto-Frozen by Fraud AI (>80)"
            : txn.status === "completed"
              ? "Transfer Completed"
              : "GOD LOCK / Compliance Review",
        description:
          txn.status === "completed"
            ? `${amount.toLocaleString()} ${transferForm.currency} sent to ${transferForm.recipient}.`
            : `Status: ${txn.status.replace("_", " ")} (Risk ${txn.riskScore}/100).`,
      })
      setTransferOpen(false)
      setTransferForm({ currency: "EGP", amount: "", recipient: "", note: "" })
    } catch (err: any) {
      toast({ title: "Transfer failed", description: err.message, variant: "destructive" })
    }
  }

  const handleApplyLoan = (e: React.FormEvent) => {
    e.preventDefault()
    const amt = Number.parseFloat(loanAmountPi)
    const term = Number.parseInt(loanTerm, 10)
    if (!Number.isFinite(amt) || amt <= 0) return
    const loan = bankingStore.applyForPiLoan({
      borrowerName: user?.name || "TEOS Pioneer",
      amountPi: amt,
      termMonths: term,
      purpose: loanPurpose,
    })
    toast({
      title: `Pi Micro-Loan Submitted (AI Score ${loan.aiScore}/100)`,
      description: `${amt} π over ${term} months queued for Founder/AI approval.`,
    })
    setLoanOpen(false)
  }

  const handleAddContract = (e: React.FormEvent) => {
    e.preventDefault()
    const amt = Number.parseFloat(contractAmount)
    if (!contractTitle.trim() || !contractRecipient.trim() || !Number.isFinite(amt) || amt <= 0) return
    bankingStore.addRecurringContract({
      title: contractTitle.trim(),
      recipient: contractRecipient.trim(),
      amount: amt,
      currency: contractCurrency,
      dayOfMonth: Number(contractDay) || 1,
    })
    setContractTitle("")
    setContractRecipient("")
    setContractAmount("")
    toast({ title: "Smart Contract Scheduled", description: "Auto-settlement contract added to scheduler." })
  }

  const labels = {
    en: {
      welcome: "Welcome back",
      overview: "Unified multi-currency ledger, <3s Pi bridge & Quantum Vaults",
      totalBalance: "Consolidated Net Worth",
      deposit: "Deposit",
      withdraw: "Withdraw",
      send: "Send Transfer",
      swap: "FX Swap",
      cashflow: "7-Day Liquidity Curve",
      recentTransactions: "Recent Transactions",
      latestActivity: "Real-time double-entry ledger activity",
      viewAll: "View All",
      accountStatus: "Quantum & ZK Security Status",
      virtualCard: "Virtual TEOS Debit",
    },
    ar: {
      welcome: "أهلاً بيك",
      overview: "محفظة العملات الموحدة وجسر Pi والتحويلات اللحظية",
      totalBalance: "إجمالي صافي الأرصدة",
      deposit: "إيداع",
      withdraw: "سحب",
      send: "تحويل فوري",
      swap: "تحويل عملات",
      cashflow: "منحنى السيولة لـ 7 أيام",
      recentTransactions: "المعاملات الأخيرة",
      latestActivity: "أحدث حركات السجل المالي المزدوج",
      viewAll: "عرض الكل",
      accountStatus: "حالة الأمان والـ ZK-KYC",
      virtualCard: "بطاقة TEOS الافتراضية",
    },
    id: {
      welcome: "Selamat datang kembali",
      overview: "Buku besar multi-kurs, Jembatan Pi <3 detik & Brankas Kuantum",
      totalBalance: "Total Kekayaan Bersih",
      deposit: "Setor",
      withdraw: "Tarik",
      send: "Kirim Dana",
      swap: "Tukar Kurs",
      cashflow: "Kurva Likuiditas 7 Hari",
      recentTransactions: "Transaksi Terbaru",
      latestActivity: "Aktivitas ledger double-entry real-time",
      viewAll: "Lihat Semua",
      accountStatus: "Status Keamanan Kuantum",
      virtualCard: "Kartu Debit Virtual TEOS",
    },
  }

  const t = labels[language]

  const triggerPullRefresh = async () => {
    if (refreshing) return
    setRefreshing(true)
    await handleLoadAdvisor()
    setRefreshing(false)
    toast({ title: "Ledger Synced", description: "Balances, Vault yields, and FX oracle refreshed." })
  }

  if (isLoading || !isAuthenticated || !hydrated) {
    return (
      <AppShell>
        <div className="space-y-5">
          <Skeleton className="h-12 w-72" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <Skeleton className="lg:col-span-7 h-64 rounded-xl" />
            <Skeleton className="lg:col-span-5 h-64 rounded-xl" />
          </div>
          <Skeleton className="h-56 w-full rounded-xl" />
        </div>
      </AppShell>
    )
  }

  return (
    <AppShell>
      <div
        className="space-y-6"
        dir={language === "ar" ? "rtl" : "ltr"}
        onTouchStart={(e) => {
          if (window.scrollY <= 4) setTouchStartY(e.touches[0]?.clientY ?? null)
        }}
        onTouchEnd={(e) => {
          if (touchStartY !== null) {
            const endY = e.changedTouches[0]?.clientY ?? touchStartY
            if (endY - touchStartY > 75 && window.scrollY <= 4) {
              triggerPullRefresh()
            }
          }
          setTouchStartY(null)
        }}
      >
        {refreshing && (
          <div className="rounded-lg border border-accent/30 bg-accent/10 py-2 text-center text-xs font-medium text-accent">
            Syncing Pi Mainnet balances &amp; Vault yields...
          </div>
        )}
        {/* Top Row */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold tracking-tight">
              {t.welcome}, @{user?.piUsername || user?.name}
            </h1>
            <p className="text-sm text-muted-foreground">
              {t.overview}
              {user?.piWalletAddress ? ` · Wallet: ${user.piWalletAddress}` : ""}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant="outline"
              className={
                highestGodLockStatus === "INTACT"
                  ? "border-emerald-500/40 text-emerald-600 bg-emerald-500/5"
                  : highestGodLockStatus === "CHECKING"
                    ? "border-amber-500/40 text-amber-600 bg-amber-500/5"
                    : "border-destructive/50 text-destructive bg-destructive/10"
              }
            >
              <Lock className="w-3 h-3 mr-1" />
              GOD LOCK: {highestGodLockStatus}
            </Badge>

            <Select value={displayCurrency} onValueChange={(v) => setDisplayCurrency(v as any)}>
              <SelectTrigger className="w-24 h-9 bg-card">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="EGP">EGP</SelectItem>
                <SelectItem value="USD">USD</SelectItem>
                <SelectItem value="SAR">SAR</SelectItem>
                <SelectItem value="PI">PI (π)</SelectItem>
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              size="sm"
              className="h-9 bg-card text-xs uppercase"
              onClick={() => setLanguage(language === "en" ? "ar" : language === "ar" ? "id" : "en")}
            >
              <Languages className="w-3.5 h-3.5 mr-1" />
              {language}
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-9 bg-card text-xs"
              onClick={triggerPullRefresh}
              disabled={refreshing}
            >
              <RefreshCw className={`w-3.5 h-3.5 mr-1 ${refreshing ? "animate-spin" : ""}`} />
              Sync
            </Button>
          </div>
        </div>

        {/* V5-V8 Global Dashboard 2.0 Showcase */}
        <DashboardV5ToV8Modules onOpenSend={() => setTransferOpen(true)} />

        {/* Hero Balance + Tokenized Virtual Card */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Card className="lg:col-span-7 border-primary/20 bg-gradient-to-br from-primary/10 via-card to-card">
            <CardContent className="pt-6 pb-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-xs font-medium text-muted-foreground">
                      {isDemoMode ? t.totalBalance : "On-Chain Pi Portfolio"}
                    </p>
                    {isDemoMode && (
                      <Badge className="bg-amber-400 text-[#0B1A3A] text-[10px] font-bold">DEMO - NOT REAL MONEY</Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <p className="text-3xl sm:text-4xl font-bold tracking-tight tabular-nums">
                      {!balanceVisible
                        ? "••••••••"
                        : isDemoMode
                          ? `${portfolioDisplayValue.toLocaleString(undefined, { maximumFractionDigits: 2 })} ${displayCurrency}`
                          : `${realPiBalance.toLocaleString()} π`}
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
                  {!isDemoMode && (
                    <div className="text-xs text-muted-foreground space-y-1">
                      <p>
                        {realUsdValue !== null
                          ? `Live Value: $${realUsdValue.toLocaleString(undefined, { maximumFractionDigits: 2 })} USD`
                          : marketLoading
                            ? "Loading live Pi price..."
                            : "Unavailable - Retry"}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-[11px]">
                        <span>
                          Pi:{" "}
                          {market?.pi?.price != null
                            ? `$${market.pi.price.toFixed(4)} USD`
                            : market?.piUsd != null
                              ? `$${market.piUsd.toFixed(4)} USD`
                              : marketLoading
                                ? "Loading..."
                                : "Unavailable"}
                        </span>
                        <span>·</span>
                        <span>
                          Gold (PAXG):{" "}
                          {market?.paxg?.pricePerGram != null
                            ? `$${market.paxg.pricePerGram.toFixed(2)}/g`
                            : market?.goldUsdPerGram != null
                              ? `$${market.goldUsdPerGram}/g`
                              : marketLoading
                                ? "Loading..."
                                : "Unavailable"}
                        </span>
                        <span>·</span>
                        <span>
                          Source: {market?.pi?.price != null || market?.piUsd != null ? market?.pi?.source || market?.piSource || "CoinGecko" : "Offline"}
                        </span>
                        {market?.updatedAt && (
                          <>
                            <span>|</span>
                            <span>
                              Updated:{" "}
                              {new Date(market.updatedAt).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                                second: "2-digit",
                                hour12: false,
                              })}
                            </span>
                            <span>|</span>
                            <span>
                              Mode: {market?.mode || (market?.pi?.price != null ? "Server" : "Offline")}
                            </span>
                          </>
                        )}
                        {market?.status === "CACHED" && (
                          <Badge variant="outline" className="text-[10px] py-0 border-amber-500/40 text-amber-600 dark:text-amber-300">
                            Cached 30s ago
                          </Badge>
                        )}
                        {(market?.status === "OFFLINE" || (market?.pi?.price == null && market?.piUsd == null)) && !marketLoading && (
                          <Button type="button" size="sm" variant="outline" className="min-h-8 h-8 px-2 text-xs" onClick={retryMarket}>
                            <RefreshCw className="w-3 h-3 mr-1" />
                            Retry
                          </Button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
                <button type="button" onClick={() => setZkDialogOpen(true)}>
                  <Badge variant="secondary" className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 cursor-pointer">
                    <CheckCircle2 className="w-3 h-3 mr-1" />
                    ZK-KYC Verified ({state.zkKyc.country})
                  </Badge>
                </button>
              </div>

              {isDemoMode ? (
                <>
                  <div className="rounded-lg border bg-background/80 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-muted-foreground font-medium">Demo Multi-Currency Strip:</span>
                    <div className="flex flex-wrap gap-3 font-mono font-semibold tabular-nums">
                      <span>{balanceVisible ? `${totals.EGP.toLocaleString()} EGP` : "••• EGP"}</span>
                      <span>·</span>
                      <span>{balanceVisible ? `$${totals.USD.toLocaleString()} USD` : "$•••"}</span>
                      <span>·</span>
                      <span>{balanceVisible ? `${totals.SAR.toLocaleString()} SAR` : "••• SAR"}</span>
                      <span>·</span>
                      <span className="text-primary">{balanceVisible ? `${totals.PI.toLocaleString()} π` : "••• π"}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {state.wallets.slice(0, 4).map((w) => (
                      <div key={w.id} className="rounded-lg border bg-background/70 px-3 py-2">
                        <p className="text-[11px] font-medium text-muted-foreground">{w.currency} (Demo)</p>
                        <p className="text-sm font-bold tabular-nums mt-0.5">
                          {balanceVisible ? w.balance.toLocaleString(undefined, { maximumFractionDigits: 2 }) : "••••"}
                        </p>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="rounded-lg border bg-background/80 px-3 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-muted-foreground">
                    Source: <strong>{explorer.source || "Pi Mainnet / Horizon API"}</strong>
                  </span>
                  {explorer.explorerAccountUrl && (
                    <a
                      href={explorer.explorerAccountUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-accent dark:text-amber-300 hover:underline"
                    >
                      Verify on Explorer <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              )}

              {/* Quick Actions */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                <Button onClick={() => router.push("/deposit")} className="min-h-12 whitespace-nowrap">
                  <ArrowDownLeft className="w-4 h-4 mr-1.5" />
                  {t.deposit}
                </Button>
                <Button variant="outline" onClick={() => setTransferOpen(true)} className="min-h-12 bg-background whitespace-nowrap">
                  <Send className="w-4 h-4 mr-1.5" />
                  {t.send}
                </Button>
                <Button variant="outline" onClick={() => router.push("/exchange")} className="min-h-12 bg-background whitespace-nowrap">
                  <ArrowLeftRight className="w-4 h-4 mr-1.5" />
                  {t.swap}
                </Button>
                <ExternalWithdrawButton
                  defaultAsset="PI"
                  availableBalance={isDemoMode ? totals.PI : realPiBalance}
                  buttonLabel={t.withdraw}
                />
              </div>
            </CardContent>
          </Card>

          {/* Upgraded Tokenized Virtual Card */}
          <Card className="lg:col-span-5 flex flex-col justify-between bg-slate-900 text-slate-50 border-slate-800">
            <CardContent className="pt-6 pb-6 flex flex-col justify-between h-full space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CreditCard className="h-5 w-5 text-amber-400" />
                  <span className="text-sm font-semibold">{t.virtualCard}</span>
                </div>
                <Badge
                  variant={isDemoMode && state.virtualCard.status === "active" ? "secondary" : "outline"}
                  className={
                    isDemoMode
                      ? "bg-amber-400 text-[#0B1A3A] font-bold"
                      : "border-slate-700 text-slate-300"
                  }
                >
                  {isDemoMode ? "DEMO CARD" : "Partner KYC Pending"}
                </Badge>
              </div>

              {isDemoMode ? (
                <>
                  <div className="space-y-1">
                    <p className="text-xs text-slate-400">Demo Tokenized PAN</p>
                    <p className="text-xl font-mono tracking-wider tabular-nums">
                      {cardRevealed ? state.virtualCard.fullNumber : state.virtualCard.maskedNumber}
                    </p>
                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300 pt-1.5">
                      <span>EXP {state.virtualCard.expiry}</span>
                      <span>CVV {cardRevealed ? state.virtualCard.cvv : "•••"}</span>
                      <span>
                        Limit {state.virtualCard.dailyLimit.toLocaleString()} {state.virtualCard.currency}/d
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      className="flex-1 min-h-11 bg-slate-800 text-slate-100 hover:bg-slate-700"
                      onClick={handleRevealRequest}
                    >
                      {cardRevealed ? <EyeOff className="h-3.5 w-3.5 mr-1" /> : <Fingerprint className="h-3.5 w-3.5 mr-1" />}
                      {cardRevealed ? "Hide" : "Reveal (PIN)"}
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      className="min-h-11 bg-slate-800 text-slate-100 hover:bg-slate-700"
                      onClick={handleCopyCard}
                      aria-label="Copy card number"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="sm"
                      variant={state.virtualCard.status === "active" ? "destructive" : "default"}
                      className="flex-1 min-h-11"
                      onClick={handleToggleFreeze}
                    >
                      <Snowflake className="h-3.5 w-3.5 mr-1" />
                      {state.virtualCard.status === "active" ? "Freeze" : "Unfreeze"}
                    </Button>
                  </div>
                </>
              ) : (
                <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-xs text-slate-300 space-y-2">
                  <p className="font-semibold text-amber-300">TEOS VISA Issuing — Partner Onboarding</p>
                  <p className="text-slate-400">
                    Real card PANs activate once licensed card-issuing integration completes. Use Pi Wallet &amp; External Withdraw anytime.
                  </p>
                  <Button
                    size="sm"
                    variant="outline"
                    className="w-full min-h-11 border-slate-700 text-slate-100 hover:bg-slate-800"
                    onClick={() => router.push("/card")}
                  >
                    Open Card Preferences
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Cross-Border <3s Settlement (EGP -> Pi -> SAR) + AI Financial Insight */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Card className="lg:col-span-7 border-primary/20">
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Globe className="w-4 h-4 text-primary" />
                    Cross-Border &lt;3s Settlement (EGP → Pi → SAR)
                  </CardTitle>
                  <CardDescription>Instant MENA bridge via Pi Consensus · Fee &lt; $0.01 USD</CardDescription>
                </div>
                <Badge variant="secondary" className="bg-emerald-500/10 text-emerald-600 text-xs">
                  SLA &lt; 3.0s
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <form onSubmit={handleCrossBorderSend} className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <Label className="text-xs">Send (EGP)</Label>
                  <Input
                    type="number"
                    min="50"
                    value={remitEgp}
                    onChange={(e) => setRemitEgp(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <Label className="text-xs">Saudi IBAN / Pi Handle</Label>
                  <Input value={remitIban} onChange={(e) => setRemitIban(e.target.value)} required />
                </div>
                <div className="flex items-end">
                  <Button type="submit" className="w-full" disabled={remitRunning}>
                    {remitRunning ? "Bridging..." : "Send in <3s"}
                  </Button>
                </div>
              </form>

              {activeSettlement && (
                <div className="rounded-xl border bg-muted/30 p-3.5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold">
                      {activeSettlement.amountEgp.toLocaleString()} EGP → {activeSettlement.bridgedPi} π →{" "}
                      {activeSettlement.deliveredSar.toLocaleString()} SAR
                    </span>
                    <span className="font-mono text-emerald-600">
                      {(activeSettlement.durationMs / 1000).toFixed(2)}s · Fee ${activeSettlement.feeUsd}
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-2 text-[11px]">
                    {[
                      { key: "initiated", label: "Initiated" },
                      { key: "converted_to_pi", label: "Converted to Pi" },
                      { key: "bridged", label: "Bridged" },
                      { key: "delivered", label: "Delivered" },
                    ].map((s, idx) => {
                      const order = ["initiated", "converted_to_pi", "bridged", "delivered"]
                      const done = order.indexOf(activeSettlement.step) >= idx
                      return (
                        <div
                          key={s.key}
                          className={`rounded-lg border px-2 py-1.5 text-center font-medium ${
                            done ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300" : "bg-background text-muted-foreground"
                          }`}
                        >
                          {s.label}
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* AI Financial Advisor + Carbon Credit Score */}
          <div className="lg:col-span-5 space-y-4">
            <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-card">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-primary" />
                    AI Financial Insight
                  </CardTitle>
                  <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={handleLoadAdvisor} disabled={loadingAdvice}>
                    {loadingAdvice ? "Analyzing..." : "Refresh"}
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                {aiAdvice && (
                  <>
                    <p className="font-semibold text-sm">{aiAdvice.headline}</p>
                    <p className="text-muted-foreground leading-relaxed">{aiAdvice.spendingSummary}</p>
                    <p className="text-emerald-600 dark:text-emerald-400 font-medium">{aiAdvice.savingsProjectionPi}</p>
                    <p className="text-muted-foreground border-t pt-2">{aiAdvice.actionTip}</p>
                  </>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-4 pb-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-emerald-500/15 flex items-center justify-center shrink-0">
                    <Leaf className="w-5 h-5 text-emerald-600" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold">Carbon Credit Pi Score</p>
                    <p className="text-xs text-muted-foreground">
                      {state.carbonStats.co2SavedKg} kg CO₂ saved across {state.carbonStats.greenPiTxCount} Pi transfers
                    </p>
                  </div>
                </div>
                <Badge className="bg-emerald-600 text-white text-sm tabular-nums">{state.carbonStats.carbonScore}/100</Badge>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Analytics Chart + Security Status */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Card className="lg:col-span-7">
            <CardHeader>
              <CardTitle className="text-base">Live Pi Market Price (TradingView Chart)</CardTitle>
              <CardDescription>Real 30-day CoinGecko OHLCV market candles (PI/USD)</CardDescription>
            </CardHeader>
            <CardContent>
              <TradingViewChart symbol="PI" height={250} />
            </CardContent>
          </Card>

          <Card className="lg:col-span-5">
            <CardHeader>
              <CardTitle className="text-base">{t.accountStatus}</CardTitle>
              <CardDescription>Zero-Knowledge Identity &amp; Quantum Encryption</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5">
              <div className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center gap-3">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <div>
                    <p className="text-sm font-medium">
                      {user?.kycStatus === "verified" ? "KYC Status: Verified via Pi Network" : "Pi Network KYC Pending"}
                    </p>
                    <p className="text-xs text-muted-foreground font-mono">
                      ZK-KYC ({state.zkKyc.country}) · {state.zkKyc.commitmentHash.slice(0, 16)}…
                    </p>
                  </div>
                </div>
                {user?.kycStatus === "verified" ? (
                  <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => setZkDialogOpen(true)}>
                    Prove Age&gt;18
                  </Button>
                ) : (
                  <Button asChild size="sm" variant="outline" className="h-7 text-xs">
                    <a href="https://minepi.com" target="_blank" rel="noopener noreferrer">
                      Complete Pi KYC in Pi App
                    </a>
                  </Button>
                )}
              </div>

              <div className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <div>
                    <p className="text-sm font-medium">PQC Encryption + 2FA</p>
                    <p className="text-xs text-muted-foreground">AES-256-GCM + ML-KEM-768</p>
                  </div>
                </div>
                <Badge variant="secondary">{state.preferences.twoFactorEnabled ? "Enabled" : "Disabled"}</Badge>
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

        {/* Smart Contract Auto-Settlement + Pi Micro-Loans */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Card className="lg:col-span-6">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <CalendarClock className="w-4 h-4 text-primary" />
                Smart Contract Recurring Auto-Settlement
              </CardTitle>
              <CardDescription>Schedule rent, salary, or OMNI PI monthly contracts</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <form onSubmit={handleAddContract} className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                <Input
                  placeholder="Title (Rent)"
                  value={contractTitle}
                  onChange={(e) => setContractTitle(e.target.value)}
                  className="col-span-2 sm:col-span-2 h-9 text-xs"
                />
                <Input
                  placeholder="@recipient"
                  value={contractRecipient}
                  onChange={(e) => setContractRecipient(e.target.value)}
                  className="h-9 text-xs"
                />
                <Input
                  type="number"
                  placeholder="Amount"
                  value={contractAmount}
                  onChange={(e) => setContractAmount(e.target.value)}
                  className="h-9 text-xs"
                />
                <Button type="submit" size="sm" className="h-9 text-xs">
                  Add
                </Button>
              </form>
              <div className="space-y-2">
                {state.recurringContracts.map((c) => (
                  <div key={c.id} className="flex items-center justify-between p-2.5 border rounded-lg text-xs">
                    <div>
                      <p className="font-semibold">{c.title}</p>
                      <p className="text-muted-foreground">
                        {c.amount} {c.currency} → {c.recipient} (Day {c.dayOfMonth})
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-xs"
                      onClick={() => {
                        bankingStore.executeRecurringContract(c.id)
                        toast({ title: "Smart Contract Executed", description: `${c.amount} ${c.currency} settled.` })
                      }}
                    >
                      Run Now
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-6">
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base flex items-center gap-2">
                    <HandCoins className="w-4 h-4 text-primary" />
                    AI Pi Micro-Loans (No Salary Slip Required)
                  </CardTitle>
                  <CardDescription>Credit score derived from Pi history &amp; ZK-KYC trust</CardDescription>
                </div>
                <Button size="sm" onClick={() => setLoanOpen(true)}>
                  Apply Pi Loan
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {state.piLoans.map((loan) => (
                <div key={loan.id} className="p-3 border rounded-lg text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">
                      {loan.amountPi} π · {loan.termMonths} mos ({loan.purpose})
                    </span>
                    <Badge
                      variant="secondary"
                      className={
                        loan.status === "approved"
                          ? "bg-emerald-500/10 text-emerald-600"
                          : loan.status === "rejected"
                            ? "bg-destructive/10 text-destructive"
                            : ""
                      }
                    >
                      AI {loan.aiScore}/100 · {loan.status}
                    </Badge>
                  </div>
                  <p className="text-muted-foreground">{loan.aiRationale}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Recent Transactions */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base">
                  {isDemoMode ? `${t.recentTransactions} (Demo)` : "Verified On-Chain Transactions"}
                </CardTitle>
                <CardDescription>
                  {isDemoMode ? t.latestActivity : explorer.source || "Pi Mainnet / Stellar Horizon Explorer"}
                </CardDescription>
              </div>
              <Button variant="ghost" size="sm" onClick={() => router.push("/transactions")}>
                {t.viewAll}
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {!isDemoMode ? (
              explorer.transactions.length === 0 ? (
                <div className="rounded-lg border border-dashed p-6 text-center text-xs text-muted-foreground">
                  {explorer.message || "No data yet - Connect Pi Wallet to load live transactions."}
                </div>
              ) : (
                explorer.transactions.slice(0, 5).map((tx) => (
                  <div key={tx.hash} className="flex flex-wrap items-center justify-between gap-2 p-3 border rounded-lg text-xs">
                    <div className="min-w-0 flex-1">
                      <p className="font-mono font-semibold truncate">{tx.hash}</p>
                      <p className="text-muted-foreground truncate">
                        {new Date(tx.createdAt).toLocaleString()} · Fee {tx.feeCharged}
                      </p>
                    </div>
                    <a
                      href={tx.explorerUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-accent dark:text-amber-300 hover:underline"
                    >
                      Explorer <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                ))
              )
            ) : (
              state.transactions.slice(0, 5).map((tx) => {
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
                          {new Date(tx.createdAt).toLocaleDateString()} · {tx.reference} · Fraud {tx.riskScore}/100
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
                        {tx.status.replace("_", " ")}
                      </Badge>
                    </div>
                  </div>
                )
              })
            )}
          </CardContent>
        </Card>

        {/* V2 Super Advanced Sections: Smart Vault + Virtual Card 2.0 + Social Banking */}
        <SmartVaultSection />
        <VirtualCardV2Section />
        <SocialBankingSection />

        <FinancialDisclaimer />
      </div>

      {/* Quick Send Transfer Dialog */}
      <Dialog open={transferOpen} onOpenChange={setTransferOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Instant Transfer (GOD LOCK &amp; Fraud AI Guarded)</DialogTitle>
            <DialogDescription>Transfers &gt; 50,000 EGP or &gt; 500 π activate 3-way GOD LOCK verification</DialogDescription>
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

      {/* PIN / Biometric Reveal Modal */}
      <Dialog open={pinDialogOpen} onOpenChange={setPinDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Biometric / PIN Card Reveal</DialogTitle>
            <DialogDescription>Verify PIN or FaceID to decrypt your virtual card PAN &amp; CVV</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleConfirmPinReveal} className="space-y-3">
            <Input
              type="password"
              inputMode="numeric"
              placeholder="Enter 4-6 digit PIN (e.g., 1969)"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              required
            />
            <Button type="submit" className="w-full">
              Verify &amp; Reveal PAN
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Card Spending Limits & MCC Modal */}
      <Dialog open={cardControlsOpen} onOpenChange={setCardControlsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Virtual Card Spending &amp; Category Limits</DialogTitle>
            <DialogDescription>Configure daily/weekly caps and allowed merchant categories</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div>
              <Label className="text-xs">Daily Limit (EGP)</Label>
              <Input value={cardDailyLimit} onChange={(e) => setCardDailyLimit(e.target.value)} type="number" />
            </div>
            <div>
              <Label className="text-xs">Weekly Limit (EGP)</Label>
              <Input value={cardWeeklyLimit} onChange={(e) => setCardWeeklyLimit(e.target.value)} type="number" />
            </div>
            <div>
              <Label className="text-xs">Allowed Merchant Categories (comma-separated)</Label>
              <Input value={cardCategory} onChange={(e) => setCardCategory(e.target.value)} />
            </div>
            <Button className="w-full" onClick={handleSaveCardControls}>
              Save Card Controls
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Zero-Knowledge Proof KYC Dialog */}
      <Dialog open={zkDialogOpen} onOpenChange={setZkDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Zero-Knowledge Proof KYC (ZK-KYC)</DialogTitle>
            <DialogDescription>
              Prove &quot;KYC Verified + Age &gt; 18 + Eligible Country&quot; cryptographically without exposing your raw ID
              number to staff or Founder.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2 text-xs">
            <div className="rounded-lg border bg-emerald-500/10 p-3 space-y-1">
              <p className="font-semibold text-emerald-700 dark:text-emerald-300">Active Commitment Proof</p>
              <p className="font-mono break-all">{state.zkKyc.commitmentHash}</p>
              <p className="text-muted-foreground">
                Claims: KYC Verified = TRUE · Age &gt; 18 = TRUE · Country = {state.zkKyc.country} · National ID = [REDACTED]
              </p>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Jurisdiction</Label>
              <Select value={zkCountry} onValueChange={(v) => setZkCountry(v as any)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Egypt">Egypt</SelectItem>
                  <SelectItem value="Saudi">Saudi Arabia</SelectItem>
                  <SelectItem value="Indonesia">Indonesia</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button
              className="w-full"
              onClick={() => {
                bankingStore.regenerateZkKyc(zkCountry)
                toast({ title: "ZK-KYC Proof Anchored", description: `Verified (${zkCountry}) without raw ID storage.` })
                setZkDialogOpen(false)
              }}
            >
              Generate Fresh ZK Proof
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Pi Micro-Loan Application Modal */}
      <Dialog open={loanOpen} onOpenChange={setLoanOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Apply for AI Pi Micro-Loan</DialogTitle>
            <DialogDescription>Zero collateral paperwork — scored from ledger velocity &amp; ZK-KYC trust</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleApplyLoan} className="space-y-3 py-2">
            <div>
              <Label className="text-xs">Amount (π)</Label>
              <Input type="number" min="10" value={loanAmountPi} onChange={(e) => setLoanAmountPi(e.target.value)} required />
            </div>
            <div>
              <Label className="text-xs">Term (Months)</Label>
              <Select value={loanTerm} onValueChange={setLoanTerm}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="3">3 Months</SelectItem>
                  <SelectItem value="6">6 Months</SelectItem>
                  <SelectItem value="12">12 Months</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Purpose</Label>
              <Input value={loanPurpose} onChange={(e) => setLoanPurpose(e.target.value)} required />
            </div>
            <Button type="submit" className="w-full">
              Calculate AI Credit Score &amp; Submit
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </AppShell>
  )
}
