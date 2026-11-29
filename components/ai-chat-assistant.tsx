"use client"

import { useState, useRef, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  MessageCircle,
  X,
  Send,
  Loader2,
  Bot,
  User,
  Globe,
  AlertCircle,
  PhoneCall,
  ArrowUpRight,
  HelpCircle,
  TrendingUp,
  Shield,
  Mic,
  MicOff,
  CheckCircle2,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { SupportTicketDialog } from "./support-ticket-dialog"
import { useAuth } from "@/contexts/auth-context"
import { bankingStore, useBankingStore } from "@/lib/banking-store"
import { useToast } from "@/hooks/use-toast"

type LangCode = "en" | "ar" | "id"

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

const QUICK_QUESTIONS: Record<LangCode, { icon: typeof HelpCircle; text: string }[]> = {
  en: [
    { icon: HelpCircle, text: "How do I send EGP to SAR in <3s?" },
    { icon: TrendingUp, text: "Summarize my multi-currency balances" },
    { icon: Shield, text: "How does GOD LOCK & ZK-KYC work?" },
    { icon: Mic, text: "Send 10 Pi to Ahmad" },
  ],
  ar: [
    { icon: HelpCircle, text: "ازاي احوّل من مصر للسعودية في أقل من 3 ثواني؟" },
    { icon: TrendingUp, text: "لخّص أرصدة محافظي دلوقتي" },
    { icon: Shield, text: "اشرحلي نظام GOD LOCK و ZK-KYC" },
    { icon: Mic, text: "ابعت 10 Pi لأحمد" },
  ],
  id: [
    { icon: HelpCircle, text: "Cara transfer EGP ke SAR di bawah 3 detik?" },
    { icon: TrendingUp, text: "Ringkas saldo dompet multi-kurs saya" },
    { icon: Shield, text: "Jelaskan keamanan GOD LOCK & ZK-KYC" },
    { icon: Mic, text: "Kirim 10 Pi ke Budi" },
  ],
}

export function AIChatAssistant() {
  const router = useRouter()
  const { user } = useAuth()
  const { toast } = useToast()
  const bankingState = useBankingStore()

  const [isOpen, setIsOpen] = useState(false)
  const [language, setLanguage] = useState<LangCode>("en")
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      content:
        "Hello! I'm your TEOS BankChain Trilingual AI (EN / مصرى / ID). Ask about your real balances, <3s remittances, or use the Mic for Voice Banking Pi!",
      timestamp: new Date(),
      language: "en",
    },
  ])
  const [inputValue, setInputValue] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [isListening, setIsListening] = useState(false)
  const [needsEscalation, setNeedsEscalation] = useState(false)
  const [showTicketDialog, setShowTicketDialog] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages, isLoading])

  useEffect(() => {
    if (isOpen) inputRef.current?.focus()
  }, [isOpen])

  const handleLanguageCycle = () => {
    const order: LangCode[] = ["en", "ar", "id"]
    const nextLang = order[(order.indexOf(language) + 1) % order.length]
    setLanguage(nextLang)
    const notice =
      nextLang === "ar"
        ? "تم التبديل للعربية (المصرية). اسألني عن رصيدك أو التحويل الفوري!"
        : nextLang === "id"
          ? "Berhasil ganti ke Bahasa Indonesia. Tanya saldo, kurs Pi, atau coba Voice Banking!"
          : "Switched to English. Ask me about wallets, <3s settlements, or Voice Banking Pi."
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
      toast({
        title: "Voice Input Fallback",
        description: "Browser SpeechRecognition unavailable — type a command like 'Send 10 Pi to Ahmad'.",
      })
      setInputValue("Send 10 Pi to Ahmad")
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
        description: `Voice Banking Pi → ${recipient}`,
        counterparty: recipient,
        rail: "pi_network",
        userId: user?.id,
        piUsername: user?.piUsername || "pioneer",
        userRole: user?.role,
      })
      toast({
        title: txn.status === "completed" ? "Voice Transfer Executed" : "Voice Transfer Queued",
        description: `${amountPi} π to ${recipient} (${txn.reference})`,
      })
    } catch (err: any) {
      toast({ title: "Transfer Failed", description: err.message, variant: "destructive" })
    }
  }

  const parseLocalVoiceTransfer = (text: string): { type: "transfer_pi"; amountPi: number; recipient: string } | null => {
    const match = text.match(/(?:send|kirim|ابعت|transfer)\s+(\d+(?:\.\d+)?)\s*(?:pi|π)\s+(?:to|ke|لـ|ل)\s+([a-zA-Z0-9_@.\u0600-\u06FF]+)/i)
    if (!match) return null
    return {
      type: "transfer_pi",
      amountPi: Number.parseFloat(match[1]),
      recipient: match[2],
    }
  }

  const handleSendMessage = async (content?: string) => {
    const messageText = (content || inputValue).trim()
    if (!messageText || isLoading) return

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
            wallets: bankingState.wallets.map((w) => ({
              currency: w.currency,
              balance: w.balance,
              type: w.type,
            })),
            zkKycVerified: bankingState.zkKyc.verified,
            carbonScore: bankingState.carbonStats.carbonScore,
            pendingTransactions: bankingState.transactions.filter((t) => t.status === "pending").length,
          },
        }),
      })

      const data = await response.json()
      if (!response.ok) {
        const localIntent = parseLocalVoiceTransfer(messageText)
        if (response.status === 503 && localIntent) {
          setMessages((prev) => [
            ...prev,
            {
              id: `a_${Date.now()}`,
              role: "assistant",
              content: `Gemini AI key is not set on server, but Voice Banking parsed your command: Send ${localIntent.amountPi} π to ${localIntent.recipient}. Confirm biometric execution below.`,
              timestamp: new Date(),
              language,
              voiceAction: localIntent,
            },
          ])
          return
        }
        throw new Error(data.error || "Unable to reach TEOS AI service.")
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
      setMessages((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: "system",
          content: error?.message || "AI service error. Please verify GEMINI_API_KEY or contact support.",
          timestamp: new Date(),
          language,
          isError: true,
        },
      ])
      setNeedsEscalation(true)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <>
      {!isOpen && (
        <Button
          onClick={() => setIsOpen(true)}
          size="lg"
          aria-label="Open TEOS AI Banking Assistant"
          className="fixed bottom-16 right-4 z-40 h-12 w-12 rounded-full shadow-lg hover:scale-105 transition-transform bg-primary text-primary-foreground lg:bottom-6 lg:h-13 lg:w-13"
        >
          <MessageCircle className="w-5 h-5" />
        </Button>
      )}

      {isOpen && (
        <Card className="fixed bottom-16 right-4 z-40 w-[calc(100vw-2rem)] max-w-md h-[min(34rem,calc(100dvh-6rem))] flex flex-col shadow-xl border border-border lg:bottom-6 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-primary text-primary-foreground">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-primary-foreground/15 flex items-center justify-center">
                <Bot className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-semibold text-sm leading-tight">TEOS Trilingual AI + Voice</h3>
                <p className="text-[11px] opacity-80">
                  {language === "ar"
                    ? "الذكاء المصرفي (مصرى)"
                    : language === "id"
                      ? "Asisten Perbankan Pi (ID)"
                      : "Banking, Compliance & Voice Pi"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLanguageCycle}
                className="h-8 px-2 text-primary-foreground hover:bg-primary-foreground/15 text-xs uppercase"
                title="Switch EN / AR / ID"
              >
                <Globe className="w-3.5 h-3.5 mr-1" />
                {language}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setIsOpen(false)}
                className="h-8 w-8 text-primary-foreground hover:bg-primary-foreground/15"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-background">
            {messages.map((message) => (
              <div
                key={message.id}
                className={cn("flex gap-2.5", {
                  "flex-row-reverse": message.role === "user",
                })}
              >
                <div
                  className={cn("w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5", {
                    "bg-primary text-primary-foreground": message.role === "assistant",
                    "bg-accent text-accent-foreground": message.role === "user",
                    "bg-destructive/15 text-destructive": message.role === "system",
                  })}
                >
                  {message.role === "assistant" ? (
                    <Bot className="w-3.5 h-3.5" />
                  ) : message.role === "system" ? (
                    <AlertCircle className="w-3.5 h-3.5" />
                  ) : (
                    <User className="w-3.5 h-3.5" />
                  )}
                </div>
                <div className={cn("flex-1 space-y-1.5 min-w-0", { "flex flex-col items-end": message.role === "user" })}>
                  <div
                    className={cn("rounded-xl px-3.5 py-2.5 max-w-[90%] text-sm", {
                      "bg-muted text-foreground": message.role === "assistant",
                      "bg-primary text-primary-foreground": message.role === "user",
                      "bg-destructive/10 text-destructive border border-destructive/20": message.role === "system",
                    })}
                    dir={message.language === "ar" ? "rtl" : "ltr"}
                  >
                    <p className="whitespace-pre-wrap leading-relaxed">{message.content}</p>
                    {message.voiceAction && (
                      <Button
                        size="sm"
                        className="mt-2 h-8 text-xs w-full"
                        onClick={() =>
                          executeVoicePiTransfer(message.voiceAction!.amountPi, message.voiceAction!.recipient)
                        }
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" />
                        Confirm Voice Pay {message.voiceAction.amountPi} π → {message.voiceAction.recipient}
                      </Button>
                    )}
                    {message.suggestedRoute && (
                      <Button
                        size="sm"
                        variant="secondary"
                        className="mt-2 h-7 text-xs"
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
              <div className="flex gap-2.5 items-center text-xs text-muted-foreground">
                <div className="w-7 h-7 rounded-full bg-primary text-primary-foreground flex items-center justify-center shrink-0">
                  <Bot className="w-3.5 h-3.5" />
                </div>
                <div className="bg-muted rounded-xl px-3.5 py-2.5 flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>{language === "ar" ? "جاري التحليل..." : language === "id" ? "Sedang menganalisa..." : "Analyzing..."}</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {needsEscalation && (
            <div className="px-4 py-2.5 bg-muted/60 border-t border-border flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs text-foreground">
                <PhoneCall className="w-3.5 h-3.5 text-primary" />
                <span>{language === "ar" ? "محتاج دعم بشري؟" : language === "id" ? "Butuh CS manusia?" : "Need human specialist?"}</span>
              </div>
              <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => setShowTicketDialog(true)}>
                {language === "ar" ? "تذكرة" : language === "id" ? "Buat Tiket" : "Open Ticket"}
              </Button>
            </div>
          )}

          {messages.length <= 2 && (
            <div className="p-3 border-t border-border bg-muted/30 grid grid-cols-2 gap-1.5">
              {QUICK_QUESTIONS[language].map((q, i) => (
                <button
                  key={i}
                  onClick={() => handleSendMessage(q.text)}
                  className="flex items-center gap-1.5 px-2.5 py-2 rounded-lg border border-border bg-card hover:bg-muted text-left text-xs transition-colors truncate"
                  dir={language === "ar" ? "rtl" : "ltr"}
                >
                  <q.icon className="w-3.5 h-3.5 shrink-0 text-primary" />
                  <span className="truncate">{q.text}</span>
                </button>
              ))}
            </div>
          )}

          <div className="p-3 border-t border-border bg-card">
            <div className="flex gap-2" dir={language === "ar" ? "rtl" : "ltr"}>
              <Button
                type="button"
                variant={isListening ? "destructive" : "outline"}
                size="icon"
                className="h-9 w-9 shrink-0"
                onClick={handleVoiceInput}
                title="Voice Banking Pi"
                aria-label="Voice Banking Pi"
              >
                {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </Button>
              <Input
                ref={inputRef}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
                placeholder={
                  language === "ar"
                    ? "اكتب سؤالك أو قول ابعت 10 Pi..."
                    : language === "id"
                      ? "Tanya saldo atau ucapkan 'Kirim 10 Pi ke Budi'..."
                      : "Ask ledger or voice 'Send 10 Pi to Ahmad'..."
                }
                className="flex-1 h-9 text-sm"
                disabled={isLoading}
              />
              <Button
                onClick={() => handleSendMessage()}
                disabled={!inputValue.trim() || isLoading}
                size="icon"
                className="h-9 w-9 shrink-0"
              >
                {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              </Button>
            </div>
          </div>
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
