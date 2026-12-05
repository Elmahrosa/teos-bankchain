"use client"

import { useState, useRef, useEffect, useMemo } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import {
  MessageCircle,
  X,
  Send,
  Loader2,
  Bot,
  Globe,
  AlertCircle,
  PhoneCall,
  ArrowUpRight,
  Mic,
  MicOff,
  CheckCircle2,
  PieChart,
  TrendingUp,
  PiggyBank,
  Sparkles,
  Camera,
  Volume2,
} from "lucide-react"
import { Bar, BarChart, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { cn } from "@/lib/utils"
import { SupportTicketDialog } from "./support-ticket-dialog"
import { useI18n } from "@/components/i18n-provider"
import { useAuth } from "@/contexts/auth-context"
import { bankingStore, useBankingStore } from "@/lib/banking-store"
import { useLiveMarket } from "@/hooks/use-live-market"
import { isPiBrowser, piPay } from "@/src/pi"
import { useToast } from "@/hooks/use-toast"

type LangCode = "en" | "id" | "ar"
type BrainTab = "chat" | "budget" | "predictor" | "autosave"

type VoiceAction =
  | { type: "transfer_pi"; amountPi: number; recipient: string; label?: string }
  | { type: "stake_pi"; amountPi: number; targetId: "flexible" | "lock90" | "lock365"; label?: string }
  | { type: "buy_rwa"; amountPi: number; targetId: string; label?: string }
  | { type: "swap_pi"; amountPi: number; targetId: string; label?: string }

interface Message {
  id: string
  role: "user" | "assistant" | "system"
  content: string
  timestamp: Date
  language?: LangCode
  suggestedRoute?: string | null
  suggestedActionLabel?: string | null
  voiceActions?: VoiceAction[]
  showBalanceChart?: boolean
  isError?: boolean
}

const QUICK_CHIPS: Record<LangCode, Array<{ label: string; prompt: string }>> = {
  en: [
    { label: "Send & Stake", prompt: "Send 10 Pi to @cairo_pioneer and stake 50 Pi" },
    { label: "Buy Dubai RWA", prompt: "Buy 3 Dubai RWA" },
    { label: "Swap 10 Pi", prompt: "Swap 10 Pi to USDT" },
    { label: "My Balance", prompt: "How much Pi do I have?" },
    { label: "Pi Score", prompt: "What is my Pi Score?" },
  ],
  id: [
    { label: "Kirim Pi", prompt: "Kirim 10 Pi ke @cairo_pioneer" },
    { label: "Cek RWA", prompt: "Tampilkan aset RWA luar negeri saya" },
    { label: "Saldo Saya", prompt: "Berapa saldo Pi saya?" },
    { label: "Tiket Murah", prompt: "Cari penerbangan murah Cairo ke Dubai" },
    { label: "AI Bot", prompt: "Buka AI Trading Bot" },
  ],
  ar: [
    { label: "إرسال Pi", prompt: "ابعت 10 Pi إلى @cairo_pioneer" },
    { label: "أصول RWA", prompt: "اعرض أصول الـ RWA الخاصة بي" },
    { label: "رصيدي", prompt: "كم رصيدي الحالي من Pi؟" },
    { label: "رحلة دبي", prompt: "ابحث عن أرخص رحلة إلى دبي" },
    { label: "بوت التداول", prompt: "افتح بوت التداول الذكي" },
  ],
}

export function AIChatAssistant() {
  const router = useRouter()
  const { user, isAuthenticated, isDemoMode } = useAuth()
  const { toast } = useToast()
  const bankingState = useBankingStore()
  const { market, explorer } = useLiveMarket()
  const { language: appLanguage, setLanguage: setAppLanguage } = useI18n()

  const [isOpen, setIsOpen] = useState(false)
  const [activeTab, setActiveTab] = useState<BrainTab>("chat")
  const language: LangCode = appLanguage === "ar" ? "ar" : appLanguage === "id" ? "id" : "en"
  const setLanguage = (nextLanguage: LangCode) => setAppLanguage(nextLanguage)
  const [voiceSpeakReply, setVoiceSpeakReply] = useState(false)
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      content:
        "Hello! I am TEOS AI — Your Personal Pi Banker. Ask 'How much Pi do I have?', say 'Send 10 Pi to @cairo_pioneer and stake 50 Pi', or check live market quotes.",
      timestamp: new Date(),
      language: "en",
    },
  ])
  const [inputValue, setInputValue] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [isListening, setIsListening] = useState(false)
  const [needsEscalation, setNeedsEscalation] = useState(false)
  const [showTicketDialog, setShowTicketDialog] = useState(false)
  const [liveCandles, setLiveCandles] = useState<Array<{ day: string; priceUsd: number }>>([])
  const [candlesLoading, setCandlesLoading] = useState(false)

  const [goalTitleInput, setGoalTitleInput] = useState(bankingState.autoSaveGoal.title)
  const [goalTargetInput, setGoalTargetInput] = useState(String(bankingState.autoSaveGoal.targetPi))

  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const receiptInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setGoalTitleInput(bankingState.autoSaveGoal.title)
    setGoalTargetInput(String(bankingState.autoSaveGoal.targetPi))
  }, [bankingState.autoSaveGoal.title, bankingState.autoSaveGoal.targetPi])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages, isLoading])

  useEffect(() => {
    if (isOpen && activeTab === "chat") inputRef.current?.focus()
  }, [isOpen, activeTab])

  useEffect(() => {
    if (!isOpen || activeTab !== "predictor") return
    let active = true
    setCandlesLoading(true)
    fetch("/api/market/candles?symbol=PI", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !Array.isArray(data?.bars)) return
        const mapped = data.bars.slice(-10).map((bar: { time: string | number; close: number }) => ({
          day:
            typeof bar.time === "number"
              ? new Date(bar.time * 1000).toLocaleDateString(undefined, { month: "short", day: "numeric" })
              : String(bar.time),
          priceUsd: Number(bar.close),
        }))
        setLiveCandles(mapped)
      })
      .catch(() => {
        // leave empty on failure
      })
      .finally(() => {
        if (active) setCandlesLoading(false)
      })
    return () => {
      active = false
    }
  }, [isOpen, activeTab])

  const rwaSummary = useMemo(() => {
    if (!isDemoMode) return { ownedTokens: 0, valuePi: 0 }
    const ownedTokens = bankingState.rwaAssets.reduce((s, a) => s + a.userTokensOwned, 0)
    const valuePi = bankingState.rwaAssets.reduce((s, a) => s + a.userTokensOwned * a.pricePerTokenPi, 0)
    return { ownedTokens, valuePi }
  }, [bankingState.rwaAssets, isDemoMode])

  const liveBudgetData = useMemo(() => {
    if (!isDemoMode) {
      const txTotals = explorer.transactions.reduce(
        (acc, tx) => {
          acc.onChain += 1
          return acc
        },
        { onChain: 0 },
      )
      if (txTotals.onChain === 0) return []
      return [{ category: "On-Chain Tx", spentPi: txTotals.onChain }]
    }
    const shopPi = Math.round(bankingState.v3.shopOrders.reduce((s, o) => s + o.totalPi, 0))
    const travelPi = Math.round(bankingState.v3.travelBookings.reduce((s, b) => s + b.totalPi, 0))
    const stocksPi = Math.round(
      bankingState.v3.stockHoldings.reduce((s, h) => {
        const px = bankingState.v3.stocks.find((st) => st.symbol === h.symbol)?.pricePi || h.avgBuyPi
        return s + h.shares * px
      }, 0),
    )
    const stakingPi = Math.round(bankingState.v3.stakingPositions.reduce((s, st) => s + st.amountPi, 0))
    const rwaPi = Math.round(rwaSummary.valuePi)
    return [
      { category: "Shop", spentPi: shopPi },
      { category: "Travel", spentPi: travelPi },
      { category: "Stocks", spentPi: stocksPi },
      { category: "Staking", spentPi: stakingPi },
      { category: "RWA", spentPi: rwaPi },
    ]
  }, [
    isDemoMode,
    explorer.transactions,
    bankingState.v3.shopOrders,
    bankingState.v3.travelBookings,
    bankingState.v3.stockHoldings,
    bankingState.v3.stocks,
    bankingState.v3.stakingPositions,
    rwaSummary.valuePi,
  ])

  useEffect(() => {
    const onOpen = () => setIsOpen(true)
    window.addEventListener("teos-open-ai-banker", onOpen)
    return () => window.removeEventListener("teos-open-ai-banker", onOpen)
  }, [])

  const speakText = (text: string) => {
    if (!voiceSpeakReply || typeof window === "undefined" || !("speechSynthesis" in window)) return
    const utter = new SpeechSynthesisUtterance(text)
    utter.lang = language === "ar" ? "ar-EG" : language === "id" ? "id-ID" : "en-US"
    window.speechSynthesis.cancel()
    window.speechSynthesis.speak(utter)
  }

  const handleLanguageCycle = () => {
    const order: LangCode[] = ["en", "id", "ar"]
    const nextLang = order[(order.indexOf(language) + 1) % order.length]
    setLanguage(nextLang)
  }

  const handleVoiceInput = () => {
    if (typeof window === "undefined") return
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SpeechRecognition) {
      toast({
        title: "Microphone Recognition Unavailable",
        description: "Type a natural language banking command below (e.g., 'Send 10 Pi to @cairo_pioneer and stake 50 Pi').",
      })
      return
    }
    const recognition = new SpeechRecognition()
    recognition.lang = language === "ar" ? "ar-EG" : language === "id" ? "id-ID" : "en-US"
    recognition.interimResults = false
    setIsListening(true)
    recognition.onresult = (event: any) => {
      const transcript = event.results?.[0]?.[0]?.transcript || ""
      setInputValue(transcript)
      setIsListening(false)
      if (transcript.trim()) handleSendMessage(transcript.trim())
    }
    recognition.onerror = () => setIsListening(false)
    recognition.onend = () => setIsListening(false)
    recognition.start()
  }

  const handleReceiptScan = (fileName?: string) => {
    if (!fileName) return
    const receiptReply: Message = {
      id: `rcp_${Date.now()}`,
      role: "assistant",
      content: `Receipt queued (${fileName}). Open Bill Pay to log verified receipt totals or ask TEOS AI to categorize it.`,
      timestamp: new Date(),
      language,
      suggestedRoute: "/bills",
      suggestedActionLabel: "Open Bill Pay",
    }
    setMessages((prev) => [...prev, receiptReply])
  }

  const executeVoiceAction = async (action: VoiceAction) => {
    if (!isAuthenticated) {
      toast({
        title: "Connect Pi Wallet First",
        description: "Sign in with Pi Network or switch to Demo Mode before executing banking actions.",
        variant: "destructive",
      })
      return
    }

    // Real Mode guard: Pi transfers invoke real Pi SDK createPayment in Pi Browser
    if (!isDemoMode && action.type === "transfer_pi") {
      if (!isPiBrowser()) {
        toast({
          title: "Pi Browser Required for Real Transfer",
          description: "Open TEOS BankChain in Pi Browser to sign real Pi Wallet payments.",
          variant: "destructive",
        })
        return
      }
      try {
        const result = await piPay(action.amountPi, `TEOS AI Transfer to ${action.recipient}`, {
          recipient: action.recipient,
        })
        toast({
          title: "Real Pi Payment Submitted",
          description: `TxID: ${result.txid || result.paymentId}`,
        })
        return
      } catch (err: unknown) {
        toast({
          title: "Pi Payment Cancelled or Failed",
          description: err instanceof Error ? err.message : "Could not complete Pi SDK transfer.",
          variant: "destructive",
        })
        return
      }
    }

    if (!isDemoMode) {
      toast({
        title: "Open Page to Confirm Real Order",
        description: "Review disclaimers and live rates directly on the target desk before committing real funds.",
      })
      return
    }

    try {
      if (action.type === "transfer_pi") {
        const txn = bankingStore.submitTransaction({
          type: "transfer",
          amount: action.amountPi,
          currency: "PI",
          description: `TEOS AI Banker Demo Transfer -> ${action.recipient}`,
          counterparty: action.recipient,
          rail: "pi_network",
          userId: user?.id,
          piUsername: user?.piUsername || "demo_user",
          userRole: user?.role,
        })
        toast({
          title: "DEMO - NOT REAL MONEY: Transfer Simulated",
          description: `${action.amountPi} π -> ${action.recipient} (${txn.reference})`,
        })
      } else if (action.type === "stake_pi") {
        const stake = bankingStore.createStake(action.targetId, action.amountPi)
        toast({
          title: "DEMO - NOT REAL MONEY: Staking Activated",
          description: `Staked ${stake.amountPi} π in ${stake.poolName} at ${stake.apyPct}% APY.`,
        })
      } else if (action.type === "buy_rwa") {
        const updated = bankingStore.buyRwaTokens(action.targetId, action.amountPi)
        toast({
          title: "DEMO - NOT REAL MONEY: Foreign RWA Acquired",
          description: `Added ${action.amountPi} tokens of ${updated.title} (${updated.annualYieldPct}% APY).`,
        })
      } else if (action.type === "swap_pi") {
        const swap = bankingStore.executeExchangeSwap("PI", action.targetId, action.amountPi)
        toast({
          title: "DEMO - NOT REAL MONEY: Instant Swap Executed",
          description: `Swapped ${swap.fromAmount} PI -> ${swap.toAmount} ${swap.toSymbol}.`,
        })
      }
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : "Action could not be completed."
      toast({ title: "Execution Failed", description: errMsg, variant: "destructive" })
    }
  }

  const parseLocalMultiCommands = (text: string): VoiceAction[] => {
    const clauses = text
      .split(/\band\b|,|then|;/i)
      .map((s) => s.trim())
      .filter(Boolean)
    const actions: VoiceAction[] = []

    for (const clause of clauses) {
      const transferMatch = clause.match(
        /(?:send|kirim|ابعت|transfer)\s+(\d+(?:\.\d+)?)\s*(?:pi|π)\s+(?:to|ke|إلى|لـ|ل)\s+([a-zA-Z0-9_@.\u0600-\u06FF-]+)/i,
      )
      if (transferMatch) {
        actions.push({
          type: "transfer_pi",
          amountPi: Number.parseFloat(transferMatch[1]),
          recipient: transferMatch[2],
        })
        continue
      }

      const stakeMatch = clause.match(/(?:stake|lock)\s+(\d+(?:\.\d+)?)\s*(?:pi|π)/i)
      if (stakeMatch) {
        const lower = clause.toLowerCase()
        const targetId =
          lower.includes("365") || lower.includes("1 year") || lower.includes("founder")
            ? "lock365"
            : lower.includes("flex")
              ? "flexible"
              : "lock90"
        actions.push({
          type: "stake_pi",
          amountPi: Number.parseFloat(stakeMatch[1]),
          targetId,
        })
        continue
      }

      const rwaMatch = clause.match(/buy\s+(\d+)\s+([a-zA-Z\s]+?)\s*(?:rwa|tokens?|token)/i)
      if (rwaMatch) {
        const count = Math.max(1, Number.parseInt(rwaMatch[1], 10))
        const tag = rwaMatch[2].toLowerCase()
        const targetId = tag.includes("dubai")
          ? "rwa_dubai_04"
          : tag.includes("gold") || tag.includes("egypt")
            ? "rwa_gold_02"
            : tag.includes("napa") || tag.includes("vineyard")
              ? "rwa_vineyard_01"
              : "rwa_solar_03"
        actions.push({ type: "buy_rwa", amountPi: count, targetId })
        continue
      }

      const swapMatch = clause.match(/swap\s+(\d+(?:\.\d+)?)\s*(?:pi|π)\s+(?:to|for|into)\s+(usdt|btc|eth|usd|eur)/i)
      if (swapMatch) {
        actions.push({
          type: "swap_pi",
          amountPi: Number.parseFloat(swapMatch[1]),
          targetId: swapMatch[2].toUpperCase(),
        })
      }
    }

    return actions
  }

  const formatActionConfirmLabel = (action: VoiceAction) => {
    if (action.label) return action.label
    if (action.type === "transfer_pi") return `Confirm Send ${action.amountPi} π -> ${action.recipient}`
    if (action.type === "stake_pi") {
      const apy = action.targetId === "lock365" ? "22%" : action.targetId === "lock90" ? "12%" : "6%"
      return `Confirm Stake ${action.amountPi} π (${apy} APY)`
    }
    if (action.type === "buy_rwa") {
      const asset = bankingState.rwaAssets.find((a) => a.id === action.targetId)
      return `Confirm Buy ${action.amountPi} ${asset?.title.split(" ").slice(0, 2).join(" ") || "Foreign RWA"}`
    }
    return `Confirm Swap ${action.amountPi} π -> ${action.targetId}`
  }

  const buildLocalReply = (text: string): Message | null => {
    const lower = text.toLowerCase()
    const parsedActions = parseLocalMultiCommands(text)
    if (parsedActions.length > 0) {
      const modeLabel = isDemoMode ? "in Demo Mode (Not Real Money)" : "via Pi Wallet"
      return {
        id: `a_${Date.now()}`,
        role: "assistant",
        content: `Parsed ${parsedActions.length} banking instruction(s) ready to confirm ${modeLabel}:`,
        timestamp: new Date(),
        language,
        voiceActions: parsedActions,
      }
    }

    if (lower.includes("how much pi") || lower.includes("balance") || lower.includes("saldo") || lower.includes("رصيد")) {
      if (!isAuthenticated) {
        return {
          id: `a_${Date.now()}`,
          role: "assistant",
          content: "No data yet — Connect your Pi Wallet or enter Demo Mode to inspect balances.",
          timestamp: new Date(),
          language,
          suggestedRoute: "/login",
          suggestedActionLabel: "Connect Pi Wallet",
        }
      }

      if (isDemoMode) {
        const piBal = bankingState.wallets.find((w) => w.currency === "PI")?.balance ?? 0
        const usdPart =
          market?.piUsd != null
            ? ` (~$${(piBal * market.piUsd).toLocaleString(undefined, { maximumFractionDigits: 2 })} USD via ${market.piSource})`
            : ""
        return {
          id: `a_${Date.now()}`,
          role: "assistant",
          content: `DEMO MODE (NOT REAL MONEY): Demo Pi balance is ${piBal.toLocaleString()} π${usdPart}, plus ${rwaSummary.ownedTokens} Foreign RWA tokens.`,
          timestamp: new Date(),
          language,
          showBalanceChart: liveBudgetData.length > 0,
          suggestedRoute: "/client-dashboard",
          suggestedActionLabel: "Open Global Dashboard",
        }
      }

      if (explorer.balancePi === null) {
        return {
          id: `a_${Date.now()}`,
          role: "assistant",
          content:
            explorer.message ||
            "No on-chain Pi balance loaded yet. Connect a valid Mainnet G... wallet in Pi Browser.",
          timestamp: new Date(),
          language,
          suggestedRoute: "/wallet",
          suggestedActionLabel: "Open Pi Wallet",
        }
      }

      const realUsd =
        market?.piUsd != null
          ? ` (~$${(explorer.balancePi * market.piUsd).toLocaleString(undefined, { maximumFractionDigits: 2 })} USD via ${market.piSource})`
          : ""
      return {
        id: `a_${Date.now()}`,
        role: "assistant",
        content: `Verified On-Chain Pi Balance (${explorer.source || "Explorer"}): ${explorer.balancePi.toLocaleString()} π${realUsd}.`,
        timestamp: new Date(),
        language,
        suggestedRoute: "/wallet",
        suggestedActionLabel: "View On-Chain Wallet",
      }
    }

    if (lower.includes("rwa")) {
      return {
        id: `a_${Date.now()}`,
        role: "assistant",
        content: isDemoMode
          ? `DEMO: You hold ${rwaSummary.ownedTokens} Foreign RWA tokens worth ${rwaSummary.valuePi} π across Napa Valley, Egypt Gold, Nile Solar, and Dubai Marina.`
          : "Explore verified Foreign RWA offerings (Napa Valley USA, Egypt Gold, Nile Solar, Dubai Marina) inside the Foreign RWA Marketplace.",
        timestamp: new Date(),
        language,
        suggestedRoute: "/rwa",
        suggestedActionLabel: "View Foreign RWA",
      }
    }

    if (lower.includes("flight") || lower.includes("travel") || lower.includes("dubai")) {
      return {
        id: `a_${Date.now()}`,
        role: "assistant",
        content: "Search live flight and hotel estimates priced against real CoinGecko Pi/USD rates inside TEOS Travel.",
        timestamp: new Date(),
        language,
        suggestedRoute: "/travel",
        suggestedActionLabel: "Open TEOS Travel",
      }
    }

    if (lower.includes("score") || lower.includes("credit") || lower.includes("pi score")) {
      return {
        id: `a_${Date.now()}`,
        role: "assistant",
        content: isDemoMode
          ? `DEMO Pi Score: ${bankingState.v3.piScore.score}/1000 (${bankingState.v3.piScore.tier}).`
          : "Pi Credit Score evaluates verified on-chain Horizon history, staking commitments, and ZK-KYC checks.",
        timestamp: new Date(),
        language,
        suggestedRoute: "/loans",
        suggestedActionLabel: "View Pi Loans & Score",
      }
    }

    if (lower.includes("ipo") || lower.includes("teos coin")) {
      return {
        id: `a_${Date.now()}`,
        role: "assistant",
        content: isDemoMode
          ? `DEMO: ${bankingState.v3.ipoState.userTeosCoins.toLocaleString()} TEOS Coins (${bankingState.v3.ipoState.stakedTeosCoins.toLocaleString()} staked).`
          : "Inspect TEOS Global IPO allocation terms and Pi SDK subscription inside the IPO Desk.",
        timestamp: new Date(),
        language,
        suggestedRoute: "/ipo",
        suggestedActionLabel: "Open TEOS Global IPO",
      }
    }

    if (lower.includes("gold") || lower.includes("vault")) {
      const goldStr =
        market?.goldPiPerGram != null
          ? `Live PAXG Gold spot: ${market.goldPiPerGram.toFixed(2)} π/gram ($${market.goldUsdPerGram?.toFixed(2)}/g).`
          : "Live gold oracle feeds are available inside Gold Vault 2.0."
      return {
        id: `a_${Date.now()}`,
        role: "assistant",
        content: goldStr,
        timestamp: new Date(),
        language,
        suggestedRoute: "/vault",
        suggestedActionLabel: "Open Gold Vault 2.0",
      }
    }

    if (lower.includes("stock") || lower.includes("aapl") || lower.includes("nvda")) {
      return {
        id: `a_${Date.now()}`,
        role: "assistant",
        content: "Track live Yahoo Finance quotes for AAPL, TSLA, NVDA, AMZN, GOOGL, and MSFT priced in Pi inside TEOS Stocks.",
        timestamp: new Date(),
        language,
        suggestedRoute: "/stocks",
        suggestedActionLabel: "Open TEOS Stocks",
      }
    }

    if (lower.includes("bot") || lower.includes("trading")) {
      return {
        id: `a_${Date.now()}`,
        role: "assistant",
        content: "Configure transparent TradingView-backed strategies in TEOS AI Trading. Remember: trading involves risk.",
        timestamp: new Date(),
        language,
        suggestedRoute: "/ai-trading",
        suggestedActionLabel: "Open AI Trading Bots",
      }
    }

    return null
  }

  const handleSendMessage = async (content?: string) => {
    const messageText = (content || inputValue).trim()
    if (!messageText || isLoading) return
    setActiveTab("chat")

    const userMessage: Message = {
      id: `u_${Date.now()}`,
      role: "user",
      content: messageText,
      timestamp: new Date(),
      language,
    }

    const updatedHistory = [...messages, userMessage]
    setMessages(updatedHistory)
    setInputValue("")

    const localInstant = buildLocalReply(messageText)
    if (localInstant) {
      setMessages((prev) => [...prev, localInstant])
      speakText(localInstant.content)
      return
    }

    setIsLoading(true)
    try {
      const piBalance = isDemoMode
        ? bankingState.wallets.find((w) => w.currency === "PI")?.balance ?? 0
        : explorer.balancePi

      // Try 5-Agent Super Intelligence NL Banking parser first for actionable banking instructions
      if (/\b(send|stake|buy|swap|rebalance|risk|audit)\b/i.test(messageText)) {
        const superRes = await fetch("/api/ai/super-intelligence", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            command: messageText,
            portfolio: {
              mode: isDemoMode ? "demo" : "real",
              piBalance: piBalance ?? 0,
              rwaTokensOwned: rwaSummary.ownedTokens,
            },
            liveMarket: {
              piUsd: market?.piUsd ?? null,
              goldPiPerGram: market?.goldPiPerGram ?? null,
            },
          }),
        })
        if (superRes.ok) {
          const sData = await superRes.json()
          const parsedCmds: VoiceAction[] = Array.isArray(sData.parsedCommands)
            ? sData.parsedCommands.map((c: { actionType: VoiceAction["type"]; targetId: string; amount: number; label: string }) =>
                c.actionType === "transfer_pi"
                  ? { type: "transfer_pi", amountPi: c.amount, recipient: c.targetId, label: c.label }
                  : c.actionType === "stake_pi"
                    ? {
                        type: "stake_pi",
                        amountPi: c.amount,
                        targetId:
                          c.targetId === "flexible" || c.targetId === "lock365" ? c.targetId : "lock90",
                        label: c.label,
                      }
                    : { type: c.actionType, amountPi: c.amount, targetId: c.targetId, label: c.label },
              )
            : []
          const replyMsg: Message = {
            id: `a_${Date.now()}`,
            role: "assistant",
            content: `[5-Agent Council: ${sData.consensusDecision} · Fraud Score ${sData.fraudScore}/100]\n${sData.autoRebalanceSuggestion}`,
            timestamp: new Date(),
            language,
            voiceActions: parsedCmds,
          }
          setMessages((prev) => [...prev, replyMsg])
          speakText(replyMsg.content)
          return
        }
      }

      const response = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: updatedHistory.map((m) => ({ role: m.role, content: m.content })),
          language,
          userContext: {
            role: user?.role || "user",
            mode: isDemoMode ? "demo" : "real",
            piUsername: user?.piUsername || "unconnected",
            piBalance: piBalance ?? 0,
            piUsdRate: market?.piUsd ?? null,
            rwaTokensOwned: rwaSummary.ownedTokens,
          },
        }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || "Unable to reach TEOS AI.")
      const localCmds = parseLocalMultiCommands(messageText)
      const assistantMessage: Message = {
        id: `a_${Date.now()}`,
        role: "assistant",
        content: data.reply,
        timestamp: new Date(),
        language,
        suggestedRoute: data.suggestedRoute,
        suggestedActionLabel: data.suggestedActionLabel,
        voiceActions: data.voiceAction ? [data.voiceAction] : localCmds,
      }
      setMessages((prev) => [...prev, assistantMessage])
      speakText(data.reply)
    } catch {
      setNeedsEscalation(true)
      const fallbackText =
        "AI service is offline or awaiting GEMINI_API_KEY configuration. You can still ask 'How much Pi do I have?' or issue direct commands like 'Send 10 Pi to @cairo_pioneer and stake 50 Pi'."
      setMessages((prev) => [
        ...prev,
        { id: `f_${Date.now()}`, role: "assistant", content: fallbackText, timestamp: new Date(), language },
      ])
    } finally {
      setIsLoading(false)
    }
  }

  const autoSaveProgress = Math.min(
    100,
    Math.round((bankingState.autoSaveGoal.currentSavedPi / Math.max(1, bankingState.autoSaveGoal.targetPi)) * 100),
  )

  return (
    <>
      {!isOpen && (
        <Button
          onClick={() => setIsOpen(true)}
          aria-label="TEOS AI - Your Pi Banker"
          className="fixed bottom-20 right-4 z-40 min-h-12 px-4 rounded-full shadow-xl hover:scale-105 transition-transform bg-primary hover:bg-primary/90 text-primary-foreground font-semibold gap-2 lg:bottom-6"
        >
          <Sparkles className="w-4 h-4 text-primary-foreground" />
          <span>TEOS AI Banker</span>
        </Button>
      )}

      {isOpen && (
        <Card className="fixed bottom-20 right-4 z-40 w-[calc(100vw-2rem)] max-w-md h-[min(39rem,calc(100dvh-6.5rem))] flex flex-col shadow-2xl border border-accent/30 lg:bottom-6 overflow-hidden">
          <div className="flex items-center justify-between border-b border-border bg-card px-4 py-3 text-foreground shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-full bg-primary border border-accent/40 flex items-center justify-center shrink-0">
                <Bot className="w-5 h-5 text-primary-foreground" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h3 className="font-bold text-sm leading-tight truncate">TEOS AI - Pi Banker</h3>
                  {isDemoMode && (
                    <Badge className="bg-amber-400 text-[#0B1A3A] text-[9px] px-1.5 py-0">DEMO</Badge>
                  )}
                </div>
                <p className="text-[11px] text-slate-300 truncate">
                  {market?.piUsd != null
                    ? `Live Pi: $${market.piUsd.toFixed(4)} (${market.piSource})`
                    : "Voice · NL Banking · Live Insights"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setVoiceSpeakReply(!voiceSpeakReply)}
                className={`h-8 w-8 text-white hover:bg-white/15 ${voiceSpeakReply ? "bg-emerald-600/40" : ""}`}
                title="Toggle AI Voice Reply"
              >
                <Volume2 className="w-3.5 h-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLanguageCycle}
                className="h-8 px-2 text-white hover:bg-white/15 text-xs uppercase"
              >
                <Globe className="w-3.5 h-3.5 mr-1" />
                {language}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setIsOpen(false)}
                className="h-8 w-8 text-white hover:bg-white/15"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-4 border-b border-border bg-muted/40 text-xs shrink-0">
            {[
              { id: "chat" as const, label: "Banker", icon: MessageCircle },
              { id: "budget" as const, label: "Portfolio", icon: PieChart },
              { id: "predictor" as const, label: "Market", icon: TrendingUp },
              { id: "autosave" as const, label: "Goal", icon: PiggyBank },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "flex items-center justify-center gap-1 py-2.5 font-medium border-b-2 transition-colors",
                  activeTab === tab.id
                    ? "border-accent text-accent dark:text-[#b794f4] bg-background"
                    : "border-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                <tab.icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            ))}
          </div>

          {activeTab === "chat" && (
            <>
              <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-muted/20">
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={cn("flex gap-2", { "flex-row-reverse": message.role === "user" })}
                  >
                    <div
                      className={cn("w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5 text-xs font-bold", {
                        "bg-primary text-primary-foreground": message.role === "assistant" || message.role === "user",
                        "bg-destructive/15 text-destructive": message.role === "system",
                      })}
                    >
                      {message.role === "assistant" ? <Bot className="w-3.5 h-3.5" /> : message.role === "system" ? <AlertCircle className="w-3.5 h-3.5" /> : <span>π</span>}
                    </div>
                    <div className={cn("flex-1 space-y-1 min-w-0", { "flex flex-col items-end": message.role === "user" })}>
                      <div
                        className={cn("rounded-2xl px-3.5 py-2.5 max-w-[92%] text-sm shadow-xs", {
                          "bg-card border border-border text-foreground rounded-tl-sm": message.role === "assistant",
                          "bg-primary text-primary-foreground rounded-tr-sm": message.role === "user",
                        })}
                        dir={message.language === "ar" ? "rtl" : "ltr"}
                      >
                        <p
                          className="whitespace-pre-wrap leading-relaxed text-xs sm:text-sm"
                          data-i18n-ignore={message.role === "user" ? true : undefined}
                        >
                          {message.content}
                        </p>

                        {message.showBalanceChart && liveBudgetData.length > 0 && (
                          <div className="h-28 w-full mt-2 bg-muted/40 rounded-lg p-1.5">
                            <ResponsiveContainer width="100%" height="100%">
                              <BarChart data={liveBudgetData}>
                                <XAxis dataKey="category" tick={{ fontSize: 9 }} />
                                <YAxis tick={{ fontSize: 9 }} width={24} />
                                <Bar dataKey="spentPi" fill="var(--chart-1)" radius={[4, 4, 0, 0]} />
                              </BarChart>
                            </ResponsiveContainer>
                          </div>
                        )}

                        {message.voiceActions && message.voiceActions.length > 0 && (
                          <div className="space-y-1.5 mt-2">
                            {message.voiceActions.map((act, idx) => (
                              <Button
                                key={`${act.type}_${idx}`}
                                size="sm"
                                className="min-h-10 text-xs w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                                onClick={() => executeVoiceAction(act)}
                              >
                                <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" />
                                {formatActionConfirmLabel(act)}
                              </Button>
                            ))}
                          </div>
                        )}

                        {message.suggestedRoute && (
                          <Button
                            size="sm"
                            variant="secondary"
                            className="mt-2 h-9 text-xs"
                            onClick={() => {
                              router.push(message.suggestedRoute!)
                              setIsOpen(false)
                            }}
                          >
                            {message.suggestedActionLabel || `Open ${message.suggestedRoute}`}
                            <ArrowUpRight className="w-3.5 h-3.5 ml-1" />
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}

                {isLoading && (
                  <div className="flex gap-2 items-center text-xs text-muted-foreground">
                    <div className="w-7 h-7 rounded-full bg-primary text-primary-foreground flex items-center justify-center shrink-0">
                      <Bot className="w-3.5 h-3.5" />
                    </div>
                    <div className="bg-card border rounded-2xl px-3.5 py-2 flex items-center gap-2">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>TEOS AI analyzing...</span>
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {needsEscalation && (
                <div className="px-4 py-2 bg-muted/60 border-t border-border flex items-center justify-between gap-2 shrink-0">
                  <div className="flex items-center gap-2 text-xs">
                    <PhoneCall className="w-3.5 h-3.5 text-accent" />
                    <span>Need human support?</span>
                  </div>
                  <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => setShowTicketDialog(true)}>
                    Open Ticket
                  </Button>
                </div>
              )}

              <div className="px-3 py-2 border-t border-border bg-muted/30 flex flex-wrap gap-1.5 shrink-0">
                {QUICK_CHIPS[language].map((chip) => (
                  <button
                    key={chip.label}
                    onClick={() => handleSendMessage(chip.prompt)}
                    className="px-2.5 py-1 rounded-md border border-accent/30 bg-card hover:bg-accent/10 text-[11px] font-medium text-accent transition-colors"
                  >
                    {chip.label}
                  </button>
                ))}
              </div>

              <div className="p-3 border-t border-border bg-card shrink-0">
                <input
                  ref={receiptInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleReceiptScan(e.target.files?.[0]?.name)}
                />
                <div className="flex gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="h-11 w-11 shrink-0"
                    onClick={() => receiptInputRef.current?.click()}
                    title="Attach Receipt Photo"
                  >
                    <Camera className="w-4 h-4 text-accent" />
                  </Button>
                  <Button
                    type="button"
                    variant={isListening ? "destructive" : "outline"}
                    size="icon"
                    className="h-11 w-11 shrink-0"
                    onClick={handleVoiceInput}
                    title="Speak Voice Command"
                  >
                    {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4 text-accent" />}
                  </Button>
                  <Input
                    ref={inputRef}
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
                    placeholder="Ask TEOS AI or 'Send 10 Pi...'..."
                    className="flex-1 h-11 text-xs sm:text-sm"
                    disabled={isLoading}
                  />
                  <Button
                    onClick={() => handleSendMessage()}
                    disabled={!inputValue.trim() || isLoading}
                    size="icon"
                    className="h-11 w-11 shrink-0 bg-primary hover:bg-primary/90 text-primary-foreground"
                  >
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </>
          )}

          {activeTab === "budget" && (
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-semibold">Portfolio Activity</h4>
                  <p className="text-xs text-muted-foreground">
                    {isDemoMode
                      ? `${liveBudgetData.reduce((s, d) => s + d.spentPi, 0).toLocaleString()} π across demo positions`
                      : explorer.connected
                        ? `${explorer.transactions.length} on-chain Horizon records`
                        : "No data yet - Connect Pi Wallet"}
                  </p>
                </div>
                <Badge className={isDemoMode ? "bg-amber-400 text-[#0B1A3A]" : "bg-primary text-primary-foreground"}>
                  {isDemoMode ? "DEMO - NOT REAL MONEY" : "On-Chain"}
                </Badge>
              </div>
              {liveBudgetData.length > 0 ? (
                <div className="h-44 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={liveBudgetData}>
                      <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} width={32} />
                      <Tooltip />
                      <Bar dataKey="spentPi" fill="var(--chart-1)" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="rounded-xl border border-dashed p-5 text-center text-xs text-muted-foreground space-y-2">
                  <p>No portfolio breakdown yet — connect your Pi Wallet in Pi Browser or try Demo Mode.</p>
                  <Button size="sm" variant="outline" onClick={() => { router.push("/wallet"); setIsOpen(false) }}>
                    Open Pi Wallet
                  </Button>
                </div>
              )}
            </div>
          )}

          {activeTab === "predictor" && (
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-semibold">Live Pi Market (7-Day)</h4>
                  <p className="text-[11px] text-muted-foreground">{market?.piSource || "CoinGecko API"}</p>
                </div>
                <Badge className="bg-emerald-600 text-white">
                  {market?.piUsd != null ? `$${market.piUsd.toFixed(4)}` : "Unavailable"}
                </Badge>
              </div>
              {candlesLoading ? (
                <div className="h-44 flex items-center justify-center text-xs text-muted-foreground">
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Loading live market candles...
                </div>
              ) : liveCandles.length > 0 ? (
                <div className="h-44 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={liveCandles}>
                      <XAxis dataKey="day" tick={{ fontSize: 10 }} />
                      <YAxis domain={["auto", "auto"]} tick={{ fontSize: 10 }} width={38} />
                      <Tooltip formatter={(v: number) => [`$${v.toFixed(4)}`, "Close"]} />
                      <Line type="monotone" dataKey="priceUsd" stroke="var(--chart-1)" strokeWidth={2.5} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="rounded-xl border border-dashed p-5 text-center text-xs text-muted-foreground">
                  Market candle data temporarily unavailable from CoinGecko API.
                </div>
              )}
              <div className="rounded-xl border bg-amber-500/10 border-amber-500/30 p-3 text-[11px] text-amber-900 dark:text-amber-200">
                Trading involves risk. Past performance does not guarantee future results.
              </div>
            </div>
          )}

          {activeTab === "autosave" && (
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold">Auto-Save Goal Tracker</h4>
                {isDemoMode && <Badge className="bg-amber-400 text-[#0B1A3A] text-[10px]">DEMO</Badge>}
              </div>
              {isDemoMode ? (
                <>
                  <div className="rounded-xl border p-3.5 space-y-2.5 bg-muted/30">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span>{bankingState.autoSaveGoal.title}</span>
                      <span className="tabular-nums text-accent">
                        {bankingState.autoSaveGoal.currentSavedPi} / {bankingState.autoSaveGoal.targetPi} π ({autoSaveProgress}%)
                      </span>
                    </div>
                    <Progress value={autoSaveProgress} className="h-2.5" />
                  </div>
                  <div className="space-y-2">
                    <Input value={goalTitleInput} onChange={(e) => setGoalTitleInput(e.target.value)} className="text-xs h-10" />
                    <div className="flex gap-2">
                      <Input type="number" min="5" value={goalTargetInput} onChange={(e) => setGoalTargetInput(e.target.value)} className="text-xs h-10" />
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-10 text-xs"
                        onClick={() => {
                          bankingStore.updateAutoSaveGoal(goalTitleInput, Number(goalTargetInput))
                          toast({ title: "Demo Goal Updated" })
                        }}
                      >
                        Save
                      </Button>
                    </div>
                  </div>
                </>
              ) : (
                <div className="rounded-xl border border-dashed p-5 text-center text-xs text-muted-foreground">
                  Savings goal automation is available on Savings Goals or in Demo Mode.
                </div>
              )}
            </div>
          )}
        </Card>
      )}

      <SupportTicketDialog
        open={showTicketDialog}
        onOpenChange={setShowTicketDialog}
        language={language === "ar" ? "ar" : "en"}
        conversationHistory={messages}
      />
    </>
  )
}
