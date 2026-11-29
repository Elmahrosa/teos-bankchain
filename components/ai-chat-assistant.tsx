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
} from "lucide-react"
import { Bar, BarChart, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { cn } from "@/lib/utils"
import { SupportTicketDialog } from "./support-ticket-dialog"
import { useAuth } from "@/contexts/auth-context"
import { bankingStore, useBankingStore } from "@/lib/banking-store"
import { useToast } from "@/hooks/use-toast"

type LangCode = "en" | "id" | "ar"
type BrainTab = "chat" | "budget" | "predictor" | "autosave"

interface Message {
  id: string
  role: "user" | "assistant" | "system"
  content: string
  timestamp: Date
  language?: LangCode
  suggestedRoute?: string | null
  suggestedActionLabel?: string | null
  voiceAction?: { type: "transfer_pi"; amountPi: number; recipient: string } | null
  isError?: boolean
}

const QUICK_CHIPS: Record<LangCode, Array<{ label: string; prompt: string }>> = {
  en: [
    { label: "Check Balance", prompt: "Check my balance across all currencies" },
    { label: "Send Pi", prompt: "Send 5 Pi to @cairo_pioneer" },
    { label: "My RWA", prompt: "Show my RWA portfolio and yield" },
    { label: "Save Goal", prompt: "Open Auto-Save 70/20/10 goal status" },
  ],
  id: [
    { label: "Check Balance", prompt: "Cek saldo saya di semua mata uang" },
    { label: "Send Pi", prompt: "Kirim 5 Pi ke @cairo_pioneer" },
    { label: "My RWA", prompt: "Tampilkan aset RWA saya dan imbal hasilnya" },
    { label: "Save Goal", prompt: "Buka status target Auto-Save 70/20/10" },
  ],
  ar: [
    { label: "Check Balance", prompt: "كم رصيدي الحالي في كل العملات؟" },
    { label: "Send Pi", prompt: "ابعت 5 Pi إلى @cairo_pioneer" },
    { label: "My RWA", prompt: "اعرض أصول الـ RWA الخاصة بي" },
    { label: "Save Goal", prompt: "افتح هدف الادخار التلقائي 70/20/10" },
  ],
}

const BUDGET_DATA = [
  { category: "Food", spentPi: 45 },
  { category: "Transport", spentPi: 18 },
  { category: "Charity", spentPi: 12 },
  { category: "Invest", spentPi: 32 },
  { category: "RWA", spentPi: 25 },
]

const PI_PREDICTION_SERIES = [
  { day: "Today", priceUsd: 50.0 },
  { day: "Day 2", priceUsd: 51.4 },
  { day: "Day 3", priceUsd: 52.1 },
  { day: "Day 4", priceUsd: 53.8 },
  { day: "Day 5", priceUsd: 53.2 },
  { day: "Day 6", priceUsd: 55.6 },
  { day: "Day 7", priceUsd: 57.2 },
]

export function AIChatAssistant() {
  const router = useRouter()
  const { user } = useAuth()
  const { toast } = useToast()
  const bankingState = useBankingStore()

  const [isOpen, setIsOpen] = useState(false)
  const [activeTab, setActiveTab] = useState<BrainTab>("chat")
  const [language, setLanguage] = useState<LangCode>("en")
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      content:
        "Hello! I am TEOS BRAIN 2.0 (EN / ID / AR). Check balances, run Voice Banking ('Send 5 Pi to @cairo_pioneer'), inspect Smart Budget, or track your 70/20/10 Save Goal.",
      timestamp: new Date(),
      language: "en",
    },
  ])
  const [inputValue, setInputValue] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [isListening, setIsListening] = useState(false)
  const [needsEscalation, setNeedsEscalation] = useState(false)
  const [showTicketDialog, setShowTicketDialog] = useState(false)

  // Auto-save form state
  const [goalTitleInput, setGoalTitleInput] = useState(bankingState.autoSaveGoal.title)
  const [goalTargetInput, setGoalTargetInput] = useState(String(bankingState.autoSaveGoal.targetPi))

  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Auto-detect Pi profile / browser language on first mount
  useEffect(() => {
    if (typeof window === "undefined") return
    const navLang = (navigator.language || "en").toLowerCase()
    const country = bankingState.zkKyc.country
    if (navLang.startsWith("id") || country === "Indonesia") {
      setLanguage("id")
    } else if (navLang.startsWith("ar")) {
      setLanguage("ar")
    }
  }, [bankingState.zkKyc.country])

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

  const handleLanguageCycle = () => {
    const order: LangCode[] = ["en", "id", "ar"]
    const nextLang = order[(order.indexOf(language) + 1) % order.length]
    setLanguage(nextLang)
    const notice =
      nextLang === "id"
        ? "Bahasa Indonesia aktif! Coba ucapkan atau ketik: 'Kirim 5 Pi ke @cairo_pioneer'."
        : nextLang === "ar"
          ? "تم التفعيل باللغة العربية! جرب: 'ابعت 5 Pi إلى @cairo_pioneer' أو 'كم رصيدي؟'."
          : "English active! Try Voice Banking: 'Send 5 Pi to @cairo_pioneer' or 'Check my balance'."
    setMessages((prev) => [
      ...prev,
      {
        id: `lang_${Date.now()}`,
        role: "assistant",
        content: notice,
        timestamp: new Date(),
        language: nextLang,
      },
    ])
  }

  const handleVoiceInput = () => {
    if (typeof window === "undefined") return
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SpeechRecognition) {
      const sample = language === "id" ? "Kirim 5 Pi ke @cairo_pioneer" : "Send 5 Pi to @cairo_pioneer"
      setInputValue(sample)
      toast({
        title: "Voice Sample Pre-filled",
        description: `Browser microphone unavailable — sample command loaded: "${sample}"`,
      })
      return
    }

    const recognition = new SpeechRecognition()
    recognition.lang = language === "ar" ? "ar-EG" : language === "id" ? "id-ID" : "en-US"
    recognition.interimResults = false
    recognition.maxAlternatives = 1

    setIsListening(true)
    recognition.onresult = (event: any) => {
      const transcript = event.results?.[0]?.[0]?.transcript || ""
      setInputValue(transcript)
      setIsListening(false)
      if (transcript.trim()) {
        handleSendMessage(transcript.trim())
      }
    }
    recognition.onerror = () => setIsListening(false)
    recognition.onend = () => setIsListening(false)
    recognition.start()
  }

  const executeVoicePiTransfer = (amountPi: number, recipient: string) => {
    try {
      const txn = bankingStore.submitTransaction({
        type: "transfer",
        amount: amountPi,
        currency: "PI",
        description: `TEOS BRAIN Voice Pay → ${recipient}`,
        counterparty: recipient,
        rail: "pi_network",
        userId: user?.id,
        piUsername: user?.piUsername || "pioneer",
        userRole: user?.role,
      })
      toast({
        title: txn.status === "completed" ? "Pi Transfer Confirmed" : "Pi Transfer Queued",
        description: `${amountPi} π sent to ${recipient} (${txn.reference})`,
      })
    } catch (err: any) {
      toast({ title: "Transfer Failed", description: err.message, variant: "destructive" })
    }
  }

  const parseLocalVoiceTransfer = (text: string): { type: "transfer_pi"; amountPi: number; recipient: string } | null => {
    const match = text.match(
      /(?:send|kirim|ابعت|transfer)\s+(\d+(?:\.\d+)?)\s*(?:pi|π)\s+(?:to|ke|إلى|لـ|ل)\s+([a-zA-Z0-9_@.\u0600-\u06FF-]+)/i,
    )
    if (!match) return null
    return {
      type: "transfer_pi",
      amountPi: Number.parseFloat(match[1]),
      recipient: match[2],
    }
  }

  const buildLocalReplyIfOffline = (text: string): Message | null => {
    const lower = text.toLowerCase()
    const voiceIntent = parseLocalVoiceTransfer(text)
    if (voiceIntent) {
      return {
        id: `a_${Date.now()}`,
        role: "assistant",
        content:
          language === "id"
            ? `Siap! Perintah suara terdeteksi: Kirim ${voiceIntent.amountPi} π ke ${voiceIntent.recipient}. Klik konfirmasi Pi di bawah ini.`
            : language === "ar"
              ? `تم فهم الأمر الصوتي: إرسال ${voiceIntent.amountPi} π إلى ${voiceIntent.recipient}. اضغط للتأكيد عبر محفظة Pi.`
              : `Voice intent parsed: Send ${voiceIntent.amountPi} π to ${voiceIntent.recipient}. Tap below to confirm with your Pi Wallet.`,
        timestamp: new Date(),
        language,
        voiceAction: voiceIntent,
      }
    }
    if (lower.includes("balance") || lower.includes("saldo") || lower.includes("رصيد")) {
      const piBal = bankingState.wallets.find((w) => w.currency === "PI")?.balance || 0
      const egpBal = bankingState.wallets.find((w) => w.currency === "EGP")?.balance || 0
      const usdBal = bankingState.wallets.find((w) => w.currency === "USD")?.balance || 0
      return {
        id: `a_${Date.now()}`,
        role: "assistant",
        content:
          language === "id"
            ? `Saldo Anda saat ini: ${piBal.toLocaleString()} π | ${egpBal.toLocaleString()} EGP | $${usdBal.toLocaleString()} USD.`
            : language === "ar"
              ? `أرصدتك الحالية: ${piBal.toLocaleString()} π | ${egpBal.toLocaleString()} EGP | $${usdBal.toLocaleString()} USD.`
              : `Your live balances: ${piBal.toLocaleString()} π | ${egpBal.toLocaleString()} EGP | $${usdBal.toLocaleString()} USD.`,
        timestamp: new Date(),
        language,
        suggestedRoute: "/wallets",
        suggestedActionLabel: "Open Wallets",
      }
    }
    if (lower.includes("rwa")) {
      return {
        id: `a_${Date.now()}`,
        role: "assistant",
        content:
          language === "id"
            ? `Anda memiliki ${rwaSummary.ownedTokens} token RWA senilai ${rwaSummary.valuePi} π (Luragung Rice, Gold Vault, Nile Solar).`
            : language === "ar"
              ? `تمتلك ${rwaSummary.ownedTokens} من رموز RWA بقيمة ${rwaSummary.valuePi} π في الذهب والطاقة والزراعة.`
              : `You currently hold ${rwaSummary.ownedTokens} RWA tokens worth ${rwaSummary.valuePi} π across Rice, Gold, and Solar assets.`,
        timestamp: new Date(),
        language,
        suggestedRoute: "/rwa",
        suggestedActionLabel: "View RWA Marketplace",
      }
    }
    if (lower.includes("save goal") || lower.includes("auto-save") || lower.includes("الادخار")) {
      setActiveTab("autosave")
      return {
        id: `a_${Date.now()}`,
        role: "assistant",
        content: `Goal "${bankingState.autoSaveGoal.title}": ${bankingState.autoSaveGoal.currentSavedPi} / ${bankingState.autoSaveGoal.targetPi} π saved using 70% Spending / 20% Saving / 10% Charity.`,
        timestamp: new Date(),
        language,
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
    setIsLoading(true)

    try {
      const response = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: updatedHistory.map((m) => ({ role: m.role, content: m.content })),
          language,
          userContext: {
            role: user?.role || "guest",
            piUsername: user?.piUsername || "pioneer",
            wallets: bankingState.wallets.map((w) => ({
              currency: w.currency,
              balance: w.balance,
              type: w.type,
            })),
            rwaTokensOwned: rwaSummary.ownedTokens,
            autoSaveGoal: bankingState.autoSaveGoal,
            zkKycVerified: bankingState.zkKyc.verified,
          },
        }),
      })

      const data = await response.json()
      if (!response.ok) {
        const localFallback = buildLocalReplyIfOffline(messageText)
        if (localFallback) {
          setMessages((prev) => [...prev, localFallback])
          return
        }
        throw new Error(data.error || "Unable to reach TEOS BRAIN AI.")
      }

      const assistantMessage: Message = {
        id: `a_${Date.now()}`,
        role: "assistant",
        content: data.reply,
        timestamp: new Date(),
        language,
        suggestedRoute: data.suggestedRoute,
        suggestedActionLabel: data.suggestedActionLabel,
        voiceAction: data.voiceAction || parseLocalVoiceTransfer(messageText),
      }

      setMessages((prev) => [...prev, assistantMessage])
      if (data.escalateToSupport) setNeedsEscalation(true)
    } catch (error: any) {
      const localFallback = buildLocalReplyIfOffline(messageText)
      if (localFallback) {
        setMessages((prev) => [...prev, localFallback])
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: `err_${Date.now()}`,
            role: "system",
            content: error?.message || "AI service unavailable. Try quick chips or contact support.",
            timestamp: new Date(),
            language,
            isError: true,
          },
        ])
        setNeedsEscalation(true)
      }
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
          aria-label="Ask TEOS AI"
          className="fixed bottom-20 right-4 z-40 min-h-12 px-4 rounded-full shadow-xl hover:scale-105 transition-transform bg-[#593B8B] hover:bg-[#492e75] text-white font-semibold gap-2 lg:bottom-6"
        >
          <Sparkles className="w-4 h-4" />
          <span>Ask TEOS AI</span>
        </Button>
      )}

      {isOpen && (
        <Card className="fixed bottom-20 right-4 z-40 w-[calc(100vw-2rem)] max-w-md h-[min(37rem,calc(100dvh-6.5rem))] flex flex-col shadow-2xl border border-[#593B8B]/30 lg:bottom-6 overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 bg-[#593B8B] text-white shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center">
                <Bot className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-semibold text-sm leading-tight">TEOS BRAIN 2.0</h3>
                <p className="text-[11px] opacity-85">
                  {language === "id"
                    ? "Penasihat Keuangan AI (ID)"
                    : language === "ar"
                      ? "المستشار المالي الذكي (AR)"
                      : "AI Financial Advisor (EN · ID · AR)"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLanguageCycle}
                className="h-8 px-2 text-white hover:bg-white/15 text-xs uppercase"
                title="Switch EN / ID / AR"
              >
                <Globe className="w-3.5 h-3.5 mr-1" />
                {language}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setIsOpen(false)}
                className="h-8 w-8 text-white hover:bg-white/15"
                aria-label="Close TEOS AI"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Sub-navigation Tabs */}
          <div className="grid grid-cols-4 border-b border-border bg-muted/40 text-xs shrink-0">
            {[
              { id: "chat" as const, label: "Chat", icon: MessageCircle },
              { id: "budget" as const, label: "Budget", icon: PieChart },
              { id: "predictor" as const, label: "Predictor", icon: TrendingUp },
              { id: "autosave" as const, label: "Auto-Save", icon: PiggyBank },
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

          {/* TAB: WHATSAPP-STYLE CHAT + VOICE */}
          {activeTab === "chat" && (
            <>
              <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-muted/20">
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={cn("flex gap-2", {
                      "flex-row-reverse": message.role === "user",
                    })}
                  >
                    <div
                      className={cn("w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5 text-xs font-bold", {
                        "bg-[#593B8B] text-white": message.role === "assistant" || message.role === "user",
                        "bg-destructive/15 text-destructive": message.role === "system",
                      })}
                    >
                      {message.role === "assistant" ? (
                        <Bot className="w-3.5 h-3.5" />
                      ) : message.role === "system" ? (
                        <AlertCircle className="w-3.5 h-3.5" />
                      ) : (
                        <span>π</span>
                      )}
                    </div>
                    <div className={cn("flex-1 space-y-1 min-w-0", { "flex flex-col items-end": message.role === "user" })}>
                      <div
                        className={cn("rounded-2xl px-3.5 py-2.5 max-w-[90%] text-sm shadow-xs", {
                          "bg-card border border-border text-foreground rounded-tl-sm": message.role === "assistant",
                          "bg-[#593B8B] text-white rounded-tr-sm": message.role === "user",
                          "bg-destructive/10 text-destructive border border-destructive/20": message.role === "system",
                        })}
                        dir={message.language === "ar" ? "rtl" : "ltr"}
                      >
                        <p className="whitespace-pre-wrap leading-relaxed">{message.content}</p>
                        {message.voiceAction && (
                          <Button
                            size="sm"
                            className="mt-2 min-h-10 text-xs w-full bg-emerald-600 hover:bg-emerald-700 text-white"
                            onClick={() =>
                              executeVoicePiTransfer(message.voiceAction!.amountPi, message.voiceAction!.recipient)
                            }
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" />
                            Confirm Pi Pay {message.voiceAction.amountPi} π → {message.voiceAction.recipient}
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
                      <p className="text-[11px] text-muted-foreground tabular-nums px-1">
                        {message.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </p>
                    </div>
                  </div>
                ))}

                {isLoading && (
                  <div className="flex gap-2 items-center text-xs text-muted-foreground">
                    <div className="w-7 h-7 rounded-full bg-[#593B8B] text-white flex items-center justify-center shrink-0">
                      <Bot className="w-3.5 h-3.5" />
                    </div>
                    <div className="bg-card border rounded-2xl px-3.5 py-2.5 flex items-center gap-2">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>
                        {language === "ar"
                          ? "جاري التحليل..."
                          : language === "id"
                            ? "Menganalisis..."
                            : "TEOS BRAIN thinking..."}
                      </span>
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {needsEscalation && (
                <div className="px-4 py-2 bg-muted/60 border-t border-border flex items-center justify-between gap-2 shrink-0">
                  <div className="flex items-center gap-2 text-xs text-foreground">
                    <PhoneCall className="w-3.5 h-3.5 text-[#593B8B]" />
                    <span>Need human support?</span>
                  </div>
                  <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => setShowTicketDialog(true)}>
                    Open Ticket
                  </Button>
                </div>
              )}

              {/* Quick Action Chips */}
              <div className="px-3 py-2 border-t border-border bg-muted/30 flex flex-wrap gap-1.5 shrink-0">
                {QUICK_CHIPS[language].map((chip) => (
                  <button
                    key={chip.label}
                    onClick={() => handleSendMessage(chip.prompt)}
                    className="px-2.5 py-1 rounded-full border border-[#593B8B]/30 bg-card hover:bg-[#593B8B]/10 text-xs font-medium text-[#593B8B] dark:text-[#c4a7f7] transition-colors"
                  >
                    [{chip.label}]
                  </button>
                ))}
              </div>

              {/* Input + Voice Mic */}
              <div className="p-3 border-t border-border bg-card shrink-0">
                <div className="flex gap-2" dir={language === "ar" ? "rtl" : "ltr"}>
                  <Button
                    type="button"
                    variant={isListening ? "destructive" : "outline"}
                    size="icon"
                    className="h-10 w-10 shrink-0"
                    onClick={handleVoiceInput}
                    title="Voice Banking (EN / ID / AR)"
                    aria-label="Voice Banking Microphone"
                  >
                    {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4 text-[#593B8B]" />}
                  </Button>
                  <Input
                    ref={inputRef}
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
                    placeholder={
                      language === "id"
                        ? "Ketik atau ucapkan 'Kirim 5 Pi ke @cairo_pioneer'..."
                        : language === "ar"
                          ? "اكتب أو قل 'ابعت 5 Pi إلى @cairo_pioneer'..."
                          : "Ask TEOS BRAIN or 'Send 5 Pi to @cairo_pioneer'..."
                    }
                    className="flex-1 h-10 text-sm"
                    disabled={isLoading}
                  />
                  <Button
                    onClick={() => handleSendMessage()}
                    disabled={!inputValue.trim() || isLoading}
                    size="icon"
                    className="h-10 w-10 shrink-0 bg-[#593B8B] hover:bg-[#492e75] text-white"
                  >
                    {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  </Button>
                </div>
              </div>
            </>
          )}

          {/* TAB: SMART BUDGET (30 DAYS) */}
          {activeTab === "budget" && (
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-semibold">30-Day Pi Spending Breakdown</h4>
                  <p className="text-xs text-muted-foreground">Total analyzed: 132 π across 5 categories</p>
                </div>
                <Badge className="bg-[#593B8B] text-white">AI Budget</Badge>
              </div>
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={BUDGET_DATA}>
                    <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} width={32} />
                    <Tooltip formatter={(v: number) => [`${v} π`, "Spent"]} />
                    <Bar dataKey="spentPi" fill="#593B8B" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs space-y-1">
                <p className="font-semibold text-amber-900 dark:text-amber-200">TEOS BRAIN Saving Suggestion</p>
                <p>
                  You spent <strong>45 Pi on Food</strong> in the last 30 days — you can save{" "}
                  <strong>10 Pi/month</strong> if you batch weekly grocery orders with Pi Merchants and route excess to
                  your Smart Vault (18% APY).
                </p>
              </div>
            </div>
          )}

          {/* TAB: 7-DAY PI PRICE PREDICTOR */}
          {activeTab === "predictor" && (
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-semibold">7-Day Pi Price Forecast</h4>
                  <p className="text-xs text-muted-foreground">TEOS Quant Model · Mainnet Velocity Index</p>
                </div>
                <Badge className="bg-emerald-600 text-white">84% Confidence</Badge>
              </div>
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={PI_PREDICTION_SERIES}>
                    <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                    <YAxis domain={[48, 60]} tick={{ fontSize: 11 }} width={34} />
                    <Tooltip formatter={(v: number) => [`$${v}`, "Projected Pi"]} />
                    <Line type="monotone" dataKey="priceUsd" stroke="#593B8B" strokeWidth={2.5} dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <div className="rounded-xl border bg-muted/40 p-3 text-xs space-y-1">
                <p className="font-semibold">Forecast Range: $51.40 – $57.20 (+14.4% 7d)</p>
                <p className="text-muted-foreground">AI prediction, not financial advice.</p>
              </div>
            </div>
          )}

          {/* TAB: AUTO-SAVE 70/20/10 GOAL */}
          {activeTab === "autosave" && (
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <div>
                <h4 className="text-sm font-semibold">Smart Auto-Save Goal (70 / 20 / 10 Split)</h4>
                <p className="text-xs text-muted-foreground">
                  Incoming Pi is auto-split: 70% Spending, 20% Saving Goal, 10% Charity.
                </p>
              </div>

              <div className="rounded-xl border p-3.5 space-y-2.5 bg-muted/30">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span>{bankingState.autoSaveGoal.title}</span>
                  <span className="tabular-nums text-[#593B8B] dark:text-[#b794f4]">
                    {bankingState.autoSaveGoal.currentSavedPi} / {bankingState.autoSaveGoal.targetPi} π ({autoSaveProgress}%)
                  </span>
                </div>
                <Progress value={autoSaveProgress} className="h-2.5" />
                <div className="grid grid-cols-3 gap-2 text-[11px] pt-1">
                  <div className="rounded bg-background p-2 text-center border">
                    <p className="font-bold">70%</p>
                    <p className="text-muted-foreground">Spending</p>
                  </div>
                  <div className="rounded bg-[#593B8B]/10 p-2 text-center border border-[#593B8B]/30">
                    <p className="font-bold text-[#593B8B] dark:text-[#b794f4]">20%</p>
                    <p className="text-muted-foreground">Saving</p>
                  </div>
                  <div className="rounded bg-emerald-500/10 p-2 text-center border border-emerald-500/30">
                    <p className="font-bold text-emerald-600">10%</p>
                    <p className="text-muted-foreground">Charity</p>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Input
                  value={goalTitleInput}
                  onChange={(e) => setGoalTitleInput(e.target.value)}
                  placeholder="Save 100 Pi for Hajj / Umrah / School"
                  className="text-xs h-9"
                />
                <div className="flex gap-2">
                  <Input
                    type="number"
                    min="5"
                    value={goalTargetInput}
                    onChange={(e) => setGoalTargetInput(e.target.value)}
                    placeholder="Target Pi"
                    className="text-xs h-9"
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-9 text-xs shrink-0"
                    onClick={() => {
                      bankingStore.updateAutoSaveGoal(goalTitleInput, Number(goalTargetInput))
                      toast({ title: "Auto-Save Goal Updated" })
                    }}
                  >
                    Save Goal
                  </Button>
                </div>
              </div>

              <Button
                className="w-full min-h-11 bg-[#593B8B] hover:bg-[#492e75] text-white text-xs"
                onClick={() => {
                  const res = bankingStore.applyAutoSaveIncomingPi(25)
                  toast({
                    title: "Incoming +25 π Auto-Split Complete",
                    description: `+${res.spendingPi} π Spend · +${res.savingPi} π Goal · +${res.charityPi} π Charity`,
                  })
                }}
              >
                Simulate +25 π Incoming (Run 70/20/10 Split)
              </Button>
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
