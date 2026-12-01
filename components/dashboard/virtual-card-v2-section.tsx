"use client"

import type React from "react"
import { useState } from "react"
import { bankingStore, useBankingStore, type CardV2Tier } from "@/lib/banking-store"
import { useAuth } from "@/contexts/auth-context"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Slider } from "@/components/ui/slider"
import { Input } from "@/components/ui/input"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  CreditCard,
  EyeOff,
  Fingerprint,
  Snowflake,
  Globe,
  ShoppingCart,
  MapPin,
  Wallet,
  ShieldCheck,
} from "lucide-react"
import { useToast } from "@/hooks/use-toast"

const CARD_STYLE: Record<CardV2Tier, string> = {
  gold: "bg-gradient-to-br from-amber-900 via-slate-900 to-amber-950 text-amber-50 border-amber-500/40",
  travel: "bg-gradient-to-br from-[#2d1b4e] via-[#593B8B] to-slate-900 text-white border-[#9d7ad2]/40",
  student: "bg-gradient-to-br from-emerald-900 via-slate-900 to-teal-950 text-emerald-50 border-emerald-500/40",
}

export function VirtualCardV2Section() {
  const { isDemoMode } = useAuth()
  const state = useBankingStore()
  const { toast } = useToast()

  const [selectedTier, setSelectedTier] = useState<CardV2Tier>("gold")
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({})
  const [pinModalOpen, setPinModalOpen] = useState(false)
  const [pinInput, setPinInput] = useState("")

  const cards = state.virtualCardsV2
  const activeCard = cards.find((c) => c.tier === selectedTier) || cards[0]
  const isRevealed = Boolean(activeCard && revealedIds[activeCard.id])

  const cardHistory = state.cardTransactionsV2.filter((t) => t.cardTier === activeCard?.tier)

  const handleToggleReveal = () => {
    if (!activeCard) return
    if (isRevealed) {
      setRevealedIds((prev) => ({ ...prev, [activeCard.id]: false }))
      return
    }
    setPinInput("")
    setPinModalOpen(true)
  }

  const handleConfirmPin = (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeCard || pinInput.trim().length < 4) {
      toast({ title: "Pi Biometric / PIN Required", description: "Enter 4+ digit PIN.", variant: "destructive" })
      return
    }
    setRevealedIds((prev) => ({ ...prev, [activeCard.id]: true }))
    setPinModalOpen(false)
    toast({ title: "Demo Card Unlocked", description: `${activeCard.name} PAN & CVV revealed.` })
  }

  if (!activeCard) return null

  return (
    <Card className="border-[#593B8B]/25">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle className="text-base flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-[#593B8B]" />
                TEOS Virtual Card 2.0 (Multi-Tier Smart Cards)
              </CardTitle>
              {isDemoMode ? (
                <Badge className="bg-amber-400 text-[#0B1A3A] text-[10px] font-bold">DEMO - NOT REAL MONEY</Badge>
              ) : (
                <Badge variant="outline" className="text-[10px]">Partner KYC Onboarding</Badge>
              )}
            </div>
            <CardDescription>
              Gold (Shopping) · Travel (0% FX Fee) · Student (50 Pi/month Parent Controlled)
            </CardDescription>
          </div>
          {isDemoMode && (
            <div className="flex flex-wrap gap-1.5">
              {cards.map((c) => (
                <Button
                  key={c.id}
                  size="sm"
                  variant={activeCard.tier === c.tier ? "default" : "outline"}
                  className={
                    activeCard.tier === c.tier ? "bg-[#593B8B] hover:bg-[#492e75] text-white" : ""
                  }
                  onClick={() => setSelectedTier(c.tier)}
                >
                  {c.name.replace("TEOS ", "")}
                </Button>
              ))}
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {!isDemoMode ? (
          <div className="rounded-xl border border-dashed p-6 text-center text-xs text-muted-foreground space-y-1">
            <p className="font-semibold text-sm text-foreground">Multi-Tier Card Issuing — Coming Soon</p>
            <p>Live Gold, Travel, and Student VISA virtual cards activate after partner KYC. Switch to Demo Mode to test card controls.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-6 space-y-4">
              <div className={`rounded-2xl border p-5 space-y-4 shadow-md ${CARD_STYLE[activeCard.tier]}`}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-bold text-base">{activeCard.name}</p>
                    <p className="text-xs opacity-80">{activeCard.subtitle}</p>
                  </div>
                  <Badge
                    className={
                      activeCard.status === "active"
                        ? "bg-emerald-500/25 text-emerald-200 border-emerald-400/40"
                        : "bg-red-500 text-white"
                    }
                  >
                    {activeCard.status === "active" ? "Demo Active" : "Frozen"}
                  </Badge>
                </div>

                <div className="space-y-1.5 pt-2">
                  <p className="text-[11px] uppercase tracking-wider opacity-70">Tap Reveal for Demo PIN</p>
                  <button
                    type="button"
                    onClick={handleToggleReveal}
                    className="text-left font-mono text-xl tracking-wider tabular-nums hover:opacity-90"
                  >
                    {isRevealed ? activeCard.fullNumber : activeCard.maskedNumber}
                  </button>
                  <div className="flex flex-wrap items-center gap-4 text-xs opacity-90 pt-1">
                    <span>EXP {activeCard.expiry}</span>
                    <span>CVV {isRevealed ? activeCard.cvv : "•••"}</span>
                    <span>Demo Balance: {activeCard.balancePi.toLocaleString()} π</span>
                    <span>FX Fee: {activeCard.fxFeePct}%</span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 pt-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    className="flex-1 min-h-11 bg-white/15 hover:bg-white/25 text-white border-0"
                    onClick={handleToggleReveal}
                  >
                    {isRevealed ? <EyeOff className="w-3.5 h-3.5 mr-1.5" /> : <Fingerprint className="w-3.5 h-3.5 mr-1.5" />}
                    {isRevealed ? "Hide PAN/CVV" : "Reveal PAN & CVV"}
                  </Button>
                  <Button
                    size="sm"
                    variant={activeCard.status === "active" ? "destructive" : "default"}
                    className="flex-1 min-h-11"
                    onClick={() => {
                      const next = activeCard.status === "active" ? "frozen" : "active"
                      bankingStore.updateCardV2(activeCard.id, { status: next })
                      toast({
                        title: next === "frozen" ? `${activeCard.name} Frozen` : `${activeCard.name} Unfrozen`,
                      })
                    }}
                  >
                    <Snowflake className="w-3.5 h-3.5 mr-1.5" />
                    {activeCard.status === "active" ? "Freeze Card" : "Unfreeze Card"}
                  </Button>
                </div>
              </div>

              <div className="rounded-xl border p-4 space-y-4">
                <Button
                  variant="outline"
                  className="w-full min-h-11 border-[#593B8B]/40 text-[#593B8B] dark:text-[#c4a7f7] font-semibold"
                  onClick={() =>
                    toast({
                      title: "Demo Card Tokenized",
                      description: `${activeCard.name} preview added to Demo Wallet.`,
                    })
                  }
                >
                  <Wallet className="w-4 h-4 mr-2" />
                  Add to Demo Pi Wallet
                </Button>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span>Daily Spend Limit</span>
                    <span className="font-bold tabular-nums">{activeCard.dailyLimitPi} Pi / day</span>
                  </div>
                  <Slider
                    min={5}
                    max={activeCard.tier === "student" ? 50 : 500}
                    step={5}
                    value={[activeCard.dailyLimitPi]}
                    onValueChange={([val]) => bankingStore.updateCardV2(activeCard.id, { dailyLimitPi: val })}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  <div className="flex items-center justify-between rounded-lg border p-2.5">
                    <span className="flex items-center gap-1.5">
                      <Globe className="w-3.5 h-3.5 text-muted-foreground" />
                      Block International
                    </span>
                    <Switch
                      checked={activeCard.blockInternational}
                      onCheckedChange={(v) => bankingStore.updateCardV2(activeCard.id, { blockInternational: v })}
                    />
                  </div>
                  <div className="flex items-center justify-between rounded-lg border p-2.5">
                    <span className="flex items-center gap-1.5">
                      <ShoppingCart className="w-3.5 h-3.5 text-muted-foreground" />
                      Block Online
                    </span>
                    <Switch
                      checked={activeCard.blockOnline}
                      onCheckedChange={(v) => bankingStore.updateCardV2(activeCard.id, { blockOnline: v })}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold">Demo Card Transactions ({activeCard.name})</h4>
                <Badge variant="outline" className="text-xs">
                  <ShieldCheck className="w-3 h-3 mr-1 text-emerald-600" />
                  Demo 3DS
                </Badge>
              </div>
              <div className="space-y-2.5">
                {(cardHistory.length ? cardHistory : state.cardTransactionsV2).map((tx) => (
                  <div key={tx.id} className="flex items-center justify-between rounded-lg border p-3 text-xs">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-[#593B8B]/15 text-[#593B8B] dark:text-[#c4a7f7] font-bold flex items-center justify-center shrink-0">
                        {tx.badgeCode}
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-sm truncate">{tx.merchant}</p>
                        <p className="text-muted-foreground flex items-center gap-1 truncate">
                          <MapPin className="w-3 h-3 text-rose-500 shrink-0" />
                          {tx.location}
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0 ml-2 tabular-nums">
                      <p className="font-bold text-sm">-{tx.amountPi} π</p>
                      <p className="text-muted-foreground">Demo Sample</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </CardContent>

      <Dialog open={pinModalOpen} onOpenChange={setPinModalOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Pi Biometric / PIN Card Reveal</DialogTitle>
            <DialogDescription>Enter your 4+ digit security PIN to view demo PAN &amp; CVV.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleConfirmPin} className="space-y-3">
            <Input
              type="password"
              inputMode="numeric"
              placeholder="Enter 4+ digit PIN"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              required
            />
            <Button type="submit" className="w-full min-h-12 bg-[#593B8B] hover:bg-[#492e75] text-white">
              Verify &amp; Reveal
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </Card>
  )
}
