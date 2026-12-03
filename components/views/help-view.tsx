"use client"

import { useState } from "react"
import { TeosPageShell } from "@/components/teos-page-shell"
import { useAuth } from "@/contexts/auth-context"
import { bankingStore, useBankingStore } from "@/lib/banking-store"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { HelpCircle, Search, Send, Bot } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

const FAQS = [
  {
    q: "How do I sign in to TEOS BankChain safely?",
    a: "TEOS uses strictly 100% Pi Core Team compliant Pi Wallet authentication—never Google OAuth or email passwords. You can also explore anytime using Try Demo Mode.",
  },
  {
    q: "What Foreign Real World Assets (RWA) can I own with Pi?",
    a: "You can own fractional equity (1 Token = 1 Pi = 0.1% Equity) in Napa Valley Vineyard (USA), Upper Egypt Gold Vault (Egypt), Nile Delta Solar (Egypt), and Dubai Marina Real Estate (UAE).",
  },
  {
    q: "How fast are TEOS Global Remittances?",
    a: "Cross-border Pi settlements arrive in under 2.4 seconds with a $0.01 flat fee, plus your first remittance carries a 0 Pi fee.",
  },
  {
    q: "How do I convert Pi to USDT, BTC, or USD?",
    a: "Open TEOS Exchange (/exchange) to swap Pi instantly into USDT, BTC, ETH, USD, or EUR with a transparent 0.1% fee (0.05% for TEOS PRO).",
  },
  {
    q: "How does TEOS Virtual Card work?",
    a: "Your TEOS VISA Debit Card deducts from your Pi balance at checkout, supports instant Freeze/Unfreeze, CVV reveal, and daily spending limits from 10 to 500 Pi.",
  },
  {
    q: "How do I contact Founder Support or report an issue?",
    a: "Use the Contact Founder form on this page—your ticket goes directly into the Founder Command Center inbox.",
  },
]

export function HelpView() {
  const { user } = useAuth()
  const state = useBankingStore()
  const { toast } = useToast()

  const [query, setQuery] = useState("")
  const [subject, setSubject] = useState("")
  const [message, setMessage] = useState("")

  const filteredFaqs = FAQS.filter(
    (f) => f.q.toLowerCase().includes(query.toLowerCase()) || f.a.toLowerCase().includes(query.toLowerCase()),
  )

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!subject.trim() || !message.trim()) return
    const msg = bankingStore.submitSupportMessage(user?.piUsername || "@demo_user", subject, message)
    setSubject("")
    setMessage("")
    toast({ title: "Sent to Founder Support Inbox", description: `Ticket ${msg.id} logged cleanly.` })
  }

  return (
    <TeosPageShell>
      <div className="space-y-6">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              <HelpCircle className="w-6 h-6 text-accent" />
              TEOS Help Center &amp; 24/7 AI Support
            </h1>
            <Badge className="bg-emerald-600 text-white">Live Founder Inbox</Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Search verified Pi Core Team banking guides or message Founder Operations directly.
          </p>
        </div>

        <div className="relative max-w-xl">
          <Search className="w-4 h-4 absolute left-3 top-3 text-muted-foreground" />
          <Input className="pl-9" placeholder="Search FAQs (e.g., Pi Auth, RWA, Card, Remittance)..." value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Card className="lg:col-span-7">
            <CardHeader>
              <CardTitle className="text-base">Frequently Asked Questions</CardTitle>
            </CardHeader>
            <CardContent>
              <Accordion type="single" collapsible className="w-full">
                {filteredFaqs.map((faq, idx) => (
                  <AccordionItem key={idx} value={`item-${idx}`}>
                    <AccordionTrigger className="text-sm text-left font-medium">{faq.q}</AccordionTrigger>
                    <AccordionContent className="text-xs text-muted-foreground leading-relaxed">{faq.a}</AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </CardContent>
          </Card>

          <Card className="lg:col-span-5 border-accent/25">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Bot className="w-4 h-4 text-accent" />
                Contact Founder Support
              </CardTitle>
              <CardDescription>Messages appear immediately inside Founder Command Center</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <form onSubmit={handleSubmit} className="space-y-3">
                <div>
                  <Label className="text-xs">Subject</Label>
                  <Input placeholder="e.g., RWA Token Settlement Inquiry" value={subject} onChange={(e) => setSubject(e.target.value)} required />
                </div>
                <div>
                  <Label className="text-xs">Message</Label>
                  <Textarea rows={4} placeholder="Describe how our team can help..." value={message} onChange={(e) => setMessage(e.target.value)} required />
                </div>
                <Button type="submit" className="w-full bg-primary hover:bg-primary/90 text-primary-foreground">
                  <Send className="w-4 h-4 mr-1.5" /> Send to Founder
                </Button>
              </form>

              {state.v3.supportMessages.length > 0 && (
                <div className="border-t pt-3 space-y-2 text-xs">
                  <p className="font-semibold">Your Recent Tickets</p>
                  {state.v3.supportMessages.slice(0, 3).map((m) => (
                    <div key={m.id} className="rounded border p-2 flex items-center justify-between">
                      <span className="truncate pr-2">{m.subject}</span>
                      <Badge variant="outline">{m.status}</Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </TeosPageShell>
  )
}
