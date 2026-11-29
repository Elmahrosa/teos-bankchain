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
} from "lucide-react"
import { cn } from "@/lib/utils"
import { SupportTicketDialog } from "./support-ticket-dialog"
import { useAuth } from "@/contexts/auth-context"
import { useBankingStore } from "@/lib/banking-store"

interface Message {
  id: string
  role: "user" | "assistant" | "system"
  content: string
  timestamp: Date
  language?: "en" | "ar"
  suggestedRoute?: string | null
  suggestedActionLabel?: string | null
  isError?: boolean
}

const QUICK_QUESTIONS = {
  en: [
    { icon: HelpCircle, text: "How do I swap Pi to EGP?" },
    { icon: TrendingUp, text: "Summarize my wallet balances" },
    { icon: Shield, text: "Explain AML & Tier approvals" },
    { icon: MessageCircle, text: "Connect to human support" },
  ],
  ar: [
    { icon: HelpCircle, text: "كيف أحوّل Pi إلى جنيه مصري؟" },
    { icon: TrendingUp, text: "لخّص أرصدة محافظي الحالية" },
    { icon: Shield, text: "اشرح متطلبات الامتثال والموافقات" },
    { icon: MessageCircle, text: "تحدث مع الدعم البشري" },
  ],
}

export function AIChatAssistant() {
  const router = useRouter()
  const { user } = useAuth()
  const bankingState = useBankingStore()

  const [isOpen, setIsOpen] = useState(false)
  const [language, setLanguage] = useState<"en" | "ar">("en")
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      content: "Hello! I'm your TEOS BankChain AI specialist. Ask me about wallets, FX rates, compliance tiers, or your activity.",
      timestamp: new Date(),
      language: "en",
    },
  ])
  const [inputValue, setInputValue] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [needsEscalation, setNeedsEscalation] = useState(false)
  const [showTicketDialog, setShowTicketDialog] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages, isLoading])

  useEffect(() => {
    if (isOpen) {
      inputRef.current?.focus()
    }
  }, [isOpen])

  const handleLanguageToggle = () => {
    const nextLang = language === "en" ? "ar" : "en"
    setLanguage(nextLang)
    setMessages((prev) => [
      ...prev,
      {
        id: `lang_${Date.now()}`,
        role: "assistant",
        content:
          nextLang === "ar"
            ? "تم التحويل إلى اللغة العربية. كيف يمكنني مساعدتك في TEOS BankChain؟"
            : "Switched to English. How can I assist you with TEOS BankChain?",
        timestamp: new Date(),
        language: nextLang,
      },
    ])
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
            pendingTransactions: bankingState.transactions.filter((t) => t.status === "pending").length,
            openAlerts: bankingState.alerts.filter((a) => a.status === "open").length,
          },
        }),
      })

      const data = await response.json()
      if (!response.ok) {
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
      }

      setMessages((prev) => [...prev, assistantMessage])
      if (data.escalateToSupport) {
        setNeedsEscalation(true)
      }

      // Non-blocking audit record
      fetch("/api/v1/compliance/audit-log", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          event_type: "ai_assistant_interaction",
          action: "chat_message",
          language,
        }),
      }).catch(() => {})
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
                <h3 className="font-semibold text-sm leading-tight">TEOS AI Specialist</h3>
                <p className="text-[11px] opacity-80">
                  {language === "en" ? "Banking & Compliance Intelligence" : "الذكاء المصرفي والامتثال"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLanguageToggle}
                className="h-8 px-2 text-primary-foreground hover:bg-primary-foreground/15 text-xs"
              >
                <Globe className="w-3.5 h-3.5 mr-1" />
                {language === "en" ? "AR" : "EN"}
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
                  <span>{language === "ar" ? "جارٍ التحليل..." : "Analyzing..."}</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {needsEscalation && (
            <div className="px-4 py-2.5 bg-muted/60 border-t border-border flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs text-foreground">
                <PhoneCall className="w-3.5 h-3.5 text-primary" />
                <span>{language === "en" ? "Need a human specialist?" : "تحتاج دعم بشري؟"}</span>
              </div>
              <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => setShowTicketDialog(true)}>
                {language === "en" ? "Open Ticket" : "فتح تذكرة"}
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
              <Input
                ref={inputRef}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
                placeholder={language === "en" ? "Ask about wallets, FX, compliance..." : "اسأل عن المحافظ أو الامتثال..."}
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
        language={language}
        conversationHistory={messages}
      />
    </>
  )
}
