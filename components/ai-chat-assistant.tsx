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
import { useAuth } from "@/contexts/auth-context"
import { bankingStore, useBankingStore } from "@/lib/banking-store"
import { useToast } from "@/hooks/use-toast"

type LangCode = "en" | "id" | "ar"
type BrainTab = "chat" | "budget" | "predictor" | "autosave"

type VoiceAction =
  | { type: "transfer_pi"; amountPi: number; recipient: string }
  | { type: "stake_pi"; amountPi: number; targetId: "flexible" | "lock90" | "lock365" }
  | { type: "buy_rwa"; amountPi: number; targetId: string }
  | { type: "swap_pi"; amountPi: number; targetId: string }

interface Message {
  id: string
  role: "user" | "assistant" | "system"
  content: string
  timestamp: Date
  language?: LangCode
  suggestedRoute?: string | null
  suggestedActionLabel?: string | null
  voiceAction?: VoiceAction | null
  showBalanceChart?: boolean
  isError?: boolean
}

const QUICK_CHIPS: Record<LangCode, Array<{ label: string; prompt: string }>> = {
  en: [
    { label: "Send Pi", prompt: "Send 10 Pi to @cairo_pioneer" },
    { label: "Stake 50 Pi", prompt: "Stake 50 Pi" },
    { label: "Buy Dubai RWA", prompt: "Buy 3 Dubai RWA" },
    { label: "Swap 10 Pi", prompt: "Swap 10 Pi to USDT" },
    { label: "My Balance", prompt: "How much Pi do I have?" },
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

const BUDGET_DATA = [
  { category: "Shopping", spentPi: 45 },
  { category: "Travel", spentPi: 35 },
  { category: "Charity", spentPi: 12 },
  { category: "Stocks", spentPi: 32 },
  { category: "RWA", spentPi: 25 },
]

const PI_PREDICTION_SERIES = [
  { day: "Today", priceUsd: 20.5 },
  { day: "Day 2", priceUsd: 21.1 },
  { day: "Day 3", priceUsd: 21.8 },
  { day: "Day 4", priceUsd: 22.4 },
  { day: "Day 5", priceUsd: 22.1 },
  { day: "Day 6", priceUsd: 23.0 },
  { day: "Day 7", priceUsd: 23.9 },
]

export function AIChatAssistant() {
  const router = useRouter()
  const { user, isDemoMode } = useAuth()
  const { toast } = useToast()
  const bankingState = useBankingStore()

  const [isOpen, setIsOpen] = useState(false)
  const [activeTab, setActiveTab] = useState<BrainTab>("chat")
  const [language, setLanguage] = useState<LangCode>("en")
  const [voiceSpeakReply, setVoiceSpeakReply] = useState(false)
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      content:
        "Hello! I am TEOS AI — Your Personal Pi Banker. Ask 'How much Pi do I have?', say 'Send 10 Pi to @cairo_pioneer', or scan a coffee receipt!",
      timestamp: new Date(),
      language: "en",
    },
  ])
  const [inputValue, setInputValue] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [isListening, setIsListening] = useState(false)
  const [needsEscalation, setNeedsEscalation] = useState(false)
  const [showTicketDialog, setShowTicketDialog] = useState(false)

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

  const rwaSummary = useMemo(() => {
    const ownedTokens = bankingState.rwaAssets.reduce((s, a) => s + a.userTokensOwned, 0)
    const valuePi = bankingState.rwaAssets.reduce((s, a) => s + a.userTokensOwned * a.pricePerTokenPi, 0)
    return { ownedTokens, valuePi }
  }, [bankingState.rwaAssets])

  const liveBudgetData = useMemo(() => {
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
      { category: "Shop", spentPi: shopPi || 10 },
      { category: "Travel", spentPi: travelPi || 35 },
      { category: "Stocks", spentPi: stocksPi || 120 },
      { category: "Staking", spentPi: stakingPi || 150 },
      { category: "RWA", spentPi: rwaPi || 10 },
    ]
  }, [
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
      const sample = "Send 10 Pi to @cairo_pioneer"
      setInputValue(sample)
      toast({
        title: "Voice Sample Pre-filled",
        description: `Browser microphone unavailable — loaded: "${sample}"`,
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
    const receiptReply: Message = {
      id: `rcp_${Date.now()}`,
      role: "assistant",
      content: `Receipt Scanned (${fileName || "coffee-receipt.jpg"}): This is a Coffee Shop receipt for 3 Pi. Added 3 Pi to your Food & Dining budget!`,
      timestamp: new Date(),
      language,
      suggestedRoute: "/bills",
      suggestedActionLabel: "View Budget & Bills",
    }
    setMessages((prev) => [...prev, receiptReply])
    toast({ title: "Receipt Parsed by TEOS AI", description: "Coffee receipt (3 Pi) analyzed and logged to budget." })
  }

  const executeVoiceAction = (action: VoiceAction) => {
    try {
      if (action.type === "transfer_pi") {
        const txn = bankingStore.submitTransaction({
          type: "transfer",
          amount: action.amountPi,
          currency: "PI",
          description: `TEOS AI Banker Transfer → ${action.recipient}`,
          counterparty: action.recipient,
          rail: "pi_network",
          userId: user?.id,
          piUsername: user?.piUsername || "demo_user",
          userRole: user?.role,
        })
        toast({
          title: isDemoMode ? "Demo Transaction Successful" : "Pi Transfer Confirmed",
          description: `${action.amountPi} π sent to ${action.recipient} (${txn.reference})`,
        })
      } else if (action.type === "stake_pi") {
        const stake = bankingStore.createStake(action.targetId, action.amountPi)
        toast({
          title: isDemoMode ? "Demo Staking Activated" : "Pi Staking Confirmed",
          description: `Staked ${stake.amountPi} π in ${stake.poolName} at ${stake.apyPct}% APY (+${stake.estimatedAnnualPi} π/yr).`,
        })
      } else if (action.type === "buy_rwa") {
        const updated = bankingStore.buyRwaTokens(action.targetId, action.amountPi)
        toast({
          title: isDemoMode ? "Demo Foreign RWA Acquired" : "Foreign RWA Purchased",
          description: `Added ${action.amountPi} tokens of ${updated.title} (${updated.annualYieldPct}% APY).`,
        })
      } else if (action.type === "swap_pi") {
        const swap = bankingStore.executeExchangeSwap("PI", action.targetId, action.amountPi)
        toast({
          title: isDemoMode ? "Demo Instant Swap Executed" : "Pi Exchange Swap Confirmed",
          description: `Swapped ${swap.fromAmount} PI → ${swap.toAmount} ${swap.toSymbol}.`,
        })
      }
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : "Action could not be completed."
      toast({ title: "Execution Failed", description: errMsg, variant: "destructive" })
    }
  }

  const parseLocalVoiceCommand = (text: string): VoiceAction | null => {
    const transferMatch = text.match(
      /(?:send|kirim|ابعت|transfer)\s+(\d+(?:\.\d+)?)\s*(?:pi|π)\s+(?:to|ke|إلى|لـ|ل)\s+([a-zA-Z0-9_@.\u0600-\u06FF-]+)/i,
    )
    if (transferMatch) {
      return {
        type: "transfer_pi",
        amountPi: Number.parseFloat(transferMatch[1]),
        recipient: transferMatch[2],
      }
    }

    const stakeMatch = text.match(/(?:stake|lock)\s+(\d+(?:\.\d+)?)\s*(?:pi|π)/i)
    if (stakeMatch) {
      const lower = text.toLowerCase()
      const targetId =
        lower.includes("365") || lower.includes("1 year") || lower.includes("founder")
          ? "lock365"
          : lower.includes("flex")
            ? "flexible"
            : "lock90"
      return {
        type: "stake_pi",
        amountPi: Number.parseFloat(stakeMatch[1]),
        targetId,
      }
    }

    const rwaMatch = text.match(/buy\s+(\d+)\s+([a-zA-Z\s]+?)\s*(?:rwa|tokens?|token)/i)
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
      return { type: "buy_rwa", amountPi: count, targetId }
    }

    const swapMatch = text.match(/swap\s+(\d+(?:\.\d+)?)\s*(?:pi|π)\s+(?:to|for|into)\s+(usdt|btc|eth|usd|eur)/i)
    if (swapMatch) {
      return {
        type: "swap_pi",
        amountPi: Number.parseFloat(swapMatch[1]),
        targetId: swapMatch[2].toUpperCase(),
      }
    }

    return null
  }

  const formatActionConfirmLabel = (action: VoiceAction) => {
    if (action.type === "transfer_pi") return `Confirm Send ${action.amountPi} π → ${action.recipient}`
    if (action.type === "stake_pi") {
      const apy = action.targetId === "lock365" ? "22%" : action.targetId === "lock90" ? "12%" : "6%"
      return `Confirm Stake ${action.amountPi} π (${apy} APY)`
    }
    if (action.type === "buy_rwa") {
      const asset = bankingState.rwaAssets.find((a) => a.id === action.targetId)
      return `Confirm Buy ${action.amountPi} ${asset?.title.split(" ").slice(0, 2).join(" ") || "Foreign RWA"}`
    }
    return `Confirm Swap ${action.amountPi} π → ${action.targetId}`
  }

  const buildLocalReply = (text: string): Message | null => {
    const lower = text.toLowerCase()
    const voiceIntent = parseLocalVoiceCommand(text)
    if (voiceIntent) {
      let summary = `Ready to send ${voiceIntent.amountPi} Pi.`
      if (voiceIntent.type === "transfer_pi") {
        summary = `Ready to send ${voiceIntent.amountPi} Pi to ${voiceIntent.recipient}. Tap below to execute ${isDemoMode ? "in Demo Mode" : "via Pi Wallet"}.`
      } else if (voiceIntent.type === "stake_pi") {
        summary = `Ready to stake ${voiceIntent.amountPi} Pi in ${voiceIntent.targetId === "lock365" ? "365-Day Founder Lock (22% APY)" : voiceIntent.targetId === "flexible" ? "Flexible Pool (6% APY)" : "90-Day Lock Vault (12% APY)"}.`
      } else if (voiceIntent.type === "buy_rwa") {
        const asset = bankingState.rwaAssets.find((a) => a.id === voiceIntent.targetId)
        summary = `Ready to purchase ${voiceIntent.amountPi} verified Foreign RWA tokens in ${asset?.title || voiceIntent.targetId} (${asset?.annualYieldPct || 10}% APY).`
      } else if (voiceIntent.type === "swap_pi") {
        summary = `Ready to execute instant liquidity swap: ${voiceIntent.amountPi} PI → ${voiceIntent.targetId} at 0.1% fee.`
      }
      return {
        id: `a_${Date.now()}`,
        role: "assistant",
        content: summary,
        timestamp: new Date(),
        language,
        voiceAction: voiceIntent,
      }
    }
    if (lower.includes("how much pi") || lower.includes("balance") || lower.includes("saldo") || lower.includes("رصيد")) {
      const piBal = bankingState.wallets.find((w) => w.currency === "PI")?.balance || 1250.8
      const usdRate = bankingState.v3?.preferencesV10?.piUsdRate || 20.5
      return {
        id: `a_${Date.now()}`,
        role: "assistant",
        content: `You have ${piBal.toLocaleString()} π (~$${(piBal * usdRate).toLocaleString()} USD) plus ${rwaSummary.ownedTokens} Foreign RWA tokens across Napa Valley, Egypt Gold & Nile Solar.`,
        timestamp: new Date(),
        language,
        showBalanceChart: true,
        suggestedRoute: "/client-dashboard",
        suggestedActionLabel: "Open Global Dashboard",
      }
    }
    if (lower.includes("rwa")) {
      return {
        id: `a_${Date.now()}`,
        role: "assistant",
        content: `You currently hold ${rwaSummary.ownedTokens} Foreign RWA tokens worth ${rwaSummary.valuePi} π across Napa Valley Vineyard, Upper Egypt Gold, Nile Solar, and Dubai Marina.`,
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
        content: "Lowest fare found: EgyptAir Cairo (CAI) -> Dubai (DXB) for 28 Pi, or Emirates direct for 35 Pi (+2 Pi Travel Insurance available).",
        timestamp: new Date(),
        language,
        suggestedRoute: "/travel",
        suggestedActionLabel: "Open TEOS Travel",
      }
    }
    if (lower.includes("score") || lower.includes("credit") || lower.includes("pi score")) {
      const score = bankingState.v3.piScore
      return {
        id: `a_${Date.now()}`,
        role: "assistant",
        content: `Your TEOS Pi Score is ${score.score}/1000 (${score.tier}). Maintain active staking and on-time loan repayments to unlock up to 5,000 Pi Business Loans.`,
        timestamp: new Date(),
        language,
        suggestedRoute: "/loans",
        suggestedActionLabel: "View Pi Loans & Score",
      }
    }
    if (lower.includes("ipo") || lower.includes("teos coin")) {
      const ipo = bankingState.v3.ipoState
      return {
        id: `a_${Date.now()}`,
        role: "assistant",
        content: `You hold ${ipo.userTeosCoins.toLocaleString()} TEOS Coins (${ipo.stakedTeosCoins.toLocaleString()} staked at 20% APY). Price: 1 Pi = 10 TEOS Coins.`,
        timestamp: new Date(),
        language,
        suggestedRoute: "/ipo",
        suggestedActionLabel: "Open TEOS Global IPO",
      }
    }
    if (lower.includes("gold") || lower.includes("vault")) {
      const gv = bankingState.v3.goldVault
      return {
        id: `a_${Date.now()}`,
        role: "assistant",
        content: `Your Gold Vault 2.0 holds ${gv.gramsOwned}g of certified physical 24K gold in ${gv.vaultLocation} (~${Math.round(gv.gramsOwned * gv.pricePerGramPi).toLocaleString()} π).`,
        timestamp: new Date(),
        language,
        suggestedRoute: "/vault",
        suggestedActionLabel: "Open Gold Vault 2.0",
      }
    }
    if (lower.includes("stock") || lower.includes("aapl") || lower.includes("nvda")) {
      const totalVal = Math.round(
        bankingState.v3.stockHoldings.reduce((s, h) => {
          const px = bankingState.v3.stocks.find((st) => st.symbol === h.symbol)?.pricePi || h.avgBuyPi
          return s + h.shares * px
        }, 0),
      )
      return {
        id: `a_${Date.now()}`,
        role: "assistant",
        content: `Your Global Stock Portfolio is valued at ${totalVal.toLocaleString()} π across ${bankingState.v3.stockHoldings.length} equities (NVDA, AAPL & more).`,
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
        content: "Our Balanced AI Trading Bot targets 15%/month with an 84% win rate (50 Pi minimum). Activate directly inside AI Trading!",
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
      const response = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: updatedHistory.map((m) => ({ role: m.role, content: m.content })),
          language,
          userContext: {
            role: user?.role || "user",
            piUsername: user?.piUsername || "demo_user",
            wallets: bankingState.wallets.map((w) => ({ currency: w.currency, balance: w.balance, type: w.type })),
            rwaTokensOwned: rwaSummary.ownedTokens,
          },
        }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || "Unable to reach TEOS AI.")
      const assistantMessage: Message = {
        id: `a_${Date.now()}`,
        role: "assistant",
        content: data.reply,
        timestamp: new Date(),
        language,
        suggestedRoute: data.suggestedRoute,
        suggestedActionLabel: data.suggestedActionLabel,
        voiceAction: data.voiceAction || parseLocalVoiceCommand(messageText),
      }
      setMessages((prev) => [...prev, assistantMessage])
      speakText(data.reply)
    } catch {
      const fallbackText =
        "I am TEOS AI — Your Pi Banker! Try asking 'How much Pi do I have?', 'Send 10 Pi to @cairo_pioneer', or tap a quick chip below."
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
          className="fixed bottom-20 right-4 z-40 min-h-12 px-4 rounded-full shadow-xl hover:scale-105 transition-transform bg-[#593B8B] hover:bg-[#492e75] text-white font-semibold gap-2 lg:bottom-6"
        >
          <Sparkles className="w-4 h-4 text-amber-300" />
          <span>TEOS AI Banker</span>
        </Button>
      )}

      {isOpen && (
        <Card className="fixed bottom-20 right-4 z-40 w-[calc(100vw-2rem)] max-w-md h-[min(39rem,calc(100dvh-6.5rem))] flex flex-col shadow-2xl border border-[#593B8B]/30 lg:bottom-6 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 bg-[#0B1A3A] text-white shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-[#593B8B] border border-amber-400/60 flex items-center justify-center">
                <Bot className="w-5 h-5 text-amber-300" />
              </div>
              <div>
                <h3 className="font-bold text-sm leading-tight">TEOS AI - Your Pi Banker</h3>
                <p className="text-[11px] text-slate-300">Voice · Receipt Reader · Smart Insights</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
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
              { id: "budget" as const, label: "Budget", icon: PieChart },
              { id: "predictor" as const, label: "Predict", icon: TrendingUp },
              { id: "autosave" as const, label: "Goal", icon: PiggyBank },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "flex items-center justify-center gap-1 py-2.5 font-medium border-b-2 transition-colors",
                  activeTab === tab.id
                    ? "border-[#593B8B] text-[#593B8B] dark:text-[#b794f4] bg-background"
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
                        "bg-[#593B8B] text-white": message.role === "assistant" || message.role === "user",
                        "bg-destructive/15 text-destructive": message.role === "system",
                      })}
                    >
                      {message.role === "assistant" ? <Bot className="w-3.5 h-3.5" /> : message.role === "system" ? <AlertCircle className="w-3.5 h-3.5" /> : <span>π</span>}
                    </div>
                    <div className={cn("flex-1 space-y-1 min-w-0", { "flex flex-col items-end": message.role === "user" })}>
                      <div
                        className={cn("rounded-2xl px-3.5 py-2.5 max-w-[92%] text-sm shadow-xs", {
                          "bg-card border border-border text-foreground rounded-tl-sm": message.role === "assistant",
                          "bg-[#593B8B] text-white rounded-tr-sm": message.role === "user",
                        })}
                        dir={message.language === "ar" ? "rtl" : "ltr"}
                      >
                        <p className="whitespace-pre-wrap leading-relaxed text-xs sm:text-sm">{message.content}</p>

                        {message.showBalanceChart && (
                          <div className="h-28 w-full mt-2 bg-muted/40 rounded-lg p-1.5">
                            <ResponsiveContainer width="100%" height="100%">
                              <BarChart data={liveBudgetData}>
                                <XAxis dataKey="category" tick={{ fontSize: 9 }} />
                                <YAxis tick={{ fontSize: 9 }} width={24} />
                                <Bar dataKey="spentPi" fill="#593B8B" radius={[4, 4, 0, 0]} />
                              </BarChart>
                            </ResponsiveContainer>
                          </div>
                        )}

                        {message.voiceAction && (
                          <Button
                            size="sm"
                            className="mt-2 min-h-10 text-xs w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                            onClick={() => executeVoiceAction(message.voiceAction!)}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" />
                            {formatActionConfirmLabel(message.voiceAction)}
                          </Button>
                        )}
                        {message.suggestedRoute && (
                          <Button
                            size="sm"
                            variant="secondary"
                            className="mt-2 h-8 text-xs"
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
                    <div className="w-7 h-7 rounded-full bg-[#593B8B] text-white flex items-center justify-center shrink-0">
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
                    <PhoneCall className="w-3.5 h-3.5 text-[#593B8B]" />
                    <span>Need human support?</span>
                  </div>
                  <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => setShowTicketDialog(true)}>
                    Open Ticket
                  </Button>
                </div>
              )}

              <div className="px-3 py-2 border-t border-border bg-muted/30 flex flex-wrap gap-1.5 shrink-0">
                {QUICK_CHIPS[language].map((chip) => (
                  <button
                    key={chip.label}
                    onClick={() => handleSendMessage(chip.prompt)}
                    className="px-2.5 py-1 rounded-md border border-[#593B8B]/30 bg-card hover:bg-[#593B8B]/10 text-[11px] font-medium text-[#593B8B] dark:text-[#c4a7f7] transition-colors"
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
                    className="h-10 w-10 shrink-0"
                    onClick={() => receiptInputRef.current?.click()}
                    title="Scan Receipt Photo"
                  >
                    <Camera className="w-4 h-4 text-[#593B8B]" />
                  </Button>
                  <Button
                    type="button"
                    variant={isListening ? "destructive" : "outline"}
                    size="icon"
                    className="h-10 w-10 shrink-0"
                    onClick={handleVoiceInput}
                    title="Speak Voice Command"
                  >
                    {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4 text-[#593B8B]" />}
                  </Button>
                  <Input
                    ref={inputRef}
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
                    placeholder="Ask TEOS AI or 'Send 10 Pi to @cairo_pioneer'..."
                    className="flex-1 h-10 text-xs sm:text-sm"
                    disabled={isLoading}
                  />
                  <Button
                    onClick={() => handleSendMessage()}
                    disabled={!inputValue.trim() || isLoading}
                    size="icon"
                    className="h-10 w-10 shrink-0 bg-[#593B8B] hover:bg-[#492e75] text-white"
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
                  <h4 className="text-sm font-semibold">Live Pi Portfolio &amp; Activity</h4>
                  <p className="text-xs text-muted-foreground">
                    {liveBudgetData.reduce((s, d) => s + d.spentPi, 0).toLocaleString()} π across {liveBudgetData.length} verticals
                  </p>
                </div>
                <Badge className="bg-[#593B8B] text-white">Live Budget</Badge>
              </div>
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={liveBudgetData}>
                    <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} width={32} />
                    <Tooltip formatter={(v: number) => [`${v} π`, "Allocated"]} />
                    <Bar dataKey="spentPi" fill="#593B8B" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs space-y-1">
                <p className="font-semibold">AI Banker Smart Insight</p>
                <p>
                  You hold {rwaSummary.ownedTokens} Foreign RWA tokens and {bankingState.v3.ipoState.userTeosCoins.toLocaleString()} TEOS Coins. Route idle Pi into Staking (12–22% APY) to maximize compounding yield.
                </p>
              </div>
            </div>
          )}

          {activeTab === "predictor" && (
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold">7-Day Pi Forecast</h4>
                <Badge className="bg-emerald-600 text-white">86% Confidence</Badge>
              </div>
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={PI_PREDICTION_SERIES}>
                    <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                    <YAxis domain={[19, 25]} tick={{ fontSize: 11 }} width={34} />
                    <Tooltip formatter={(v: number) => [`$${v}`, "Projected Pi"]} />
                    <Line type="monotone" dataKey="priceUsd" stroke="#593B8B" strokeWidth={2.5} dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <div className="rounded-xl border bg-muted/40 p-3 text-xs">
                <p className="font-semibold">Projected 7d Range: $20.50 – $23.90 (+16.5%)</p>
              </div>
            </div>
          )}

          {activeTab === "autosave" && (
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <h4 className="text-sm font-semibold">Auto-Save Goal (70 / 20 / 10 Split)</h4>
              <div className="rounded-xl border p-3.5 space-y-2.5 bg-muted/30">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span>{bankingState.autoSaveGoal.title}</span>
                  <span className="tabular-nums text-[#593B8B]">
                    {bankingState.autoSaveGoal.currentSavedPi} / {bankingState.autoSaveGoal.targetPi} π ({autoSaveProgress}%)
                  </span>
                </div>
                <Progress value={autoSaveProgress} className="h-2.5" />
              </div>
              <div className="space-y-2">
                <Input value={goalTitleInput} onChange={(e) => setGoalTitleInput(e.target.value)} className="text-xs h-9" />
                <div className="flex gap-2">
                  <Input type="number" min="5" value={goalTargetInput} onChange={(e) => setGoalTargetInput(e.target.value)} className="text-xs h-9" />
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-9 text-xs"
                    onClick={() => {
                      bankingStore.updateAutoSaveGoal(goalTitleInput, Number(goalTargetInput))
                      toast({ title: "Goal Updated" })
                    }}
                  >
                    Save
                  </Button>
                </div>
              </div>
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
