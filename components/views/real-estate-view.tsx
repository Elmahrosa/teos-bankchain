"use client"

import { useState } from "react"
import { TeosPageShell } from "@/components/teos-page-shell"
import { useAuth } from "@/contexts/auth-context"
import { bankingStore, useBankingStore, type RealEstateProperty } from "@/lib/banking-store"
import { FinancialDisclaimer } from "@/components/financial-disclaimer"
import { ConfettiCelebration } from "@/components/confetti-celebration"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Building, MapPin, Calendar, Sparkles } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

export function RealEstateView() {
  const { isDemoMode } = useAuth()
  const state = useBankingStore()
  const { toast } = useToast()
  const [selected, setSelected] = useState<RealEstateProperty | null>(null)
  const [showConfetti, setShowConfetti] = useState(false)

  const handleBuy = (propId: string, mode: "full" | "fractional", tokens = 1) => {
    try {
      bankingStore.buyRealEstate(propId, mode, tokens)
      setShowConfetti(true)
      setSelected(null)
      toast({
        title: mode === "full" ? "Full Property Deed Issued!" : "Fractional Property Token Purchased!",
        description: mode === "full" ? "Title recorded on TEOS Registry." : `+${tokens} token (100 π) added to your holdings.`,
      })
    } catch (err: any) {
      toast({ title: "Purchase Failed", description: err.message, variant: "destructive" })
    }
  }

  return (
    <TeosPageShell>
      <ConfettiCelebration active={showConfetti} onComplete={() => setShowConfetti(false)} />

      <div className="space-y-6">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              <Building className="w-6 h-6 text-[#593B8B]" />
              TEOS Real Estate — Global Foreign Properties
            </h1>
            <Badge className="bg-emerald-600 text-white">Full Deed or 100 π Fractional</Badge>
            {isDemoMode && <Badge className="bg-amber-400 text-[#0B1A3A] font-bold">DEMO - NOT REAL MONEY</Badge>}
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Acquire luxury properties in Dubai, California, Cairo, and Paris with instant Pi settlement or 12-month installments.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {state.v3.realEstateProperties.map((prop) => (
            <Card key={prop.id} className="overflow-hidden flex flex-col border-[#593B8B]/20">
              <div className="h-56 w-full bg-slate-900 overflow-hidden">
                <img
                  src={prop.imageUrl}
                  alt={prop.title}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    e.currentTarget.src = prop.fallbackUrl
                  }}
                  className="w-full h-full object-cover"
                />
              </div>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1 text-muted-foreground">
                    <MapPin className="w-3.5 h-3.5 text-[#593B8B]" /> {prop.cityCountry}
                  </span>
                  <Badge variant="outline">
                    Owned: {prop.ownedFull ? "FULL DEED" : `${prop.fractionalTokensOwned} tokens`}
                  </Badge>
                </div>
                <CardTitle className="text-lg">{prop.title}</CardTitle>
                <CardDescription className="text-xs">{prop.specs}</CardDescription>
              </CardHeader>
              <CardContent className="mt-auto space-y-3">
                <div className="flex items-baseline justify-between">
                  <div>
                    <p className="text-xs text-muted-foreground">Full Purchase Price</p>
                    <p className="text-xl font-bold text-[#593B8B] dark:text-[#c4a7f7]">{prop.fullPricePi.toLocaleString()} π</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-muted-foreground">Fractional Entry</p>
                    <p className="text-sm font-bold text-emerald-600">{prop.fractionalTokenPi} π / token</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="outline" onClick={() => setSelected(prop)}>
                    Inspect &amp; Installment
                  </Button>
                  <Button className="bg-[#593B8B] hover:bg-[#492e75] text-white" onClick={() => handleBuy(prop.id, "fractional", 1)}>
                    <Sparkles className="w-4 h-4 mr-1" /> Buy 100 π Share
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <FinancialDisclaimer />
      </div>

      <Dialog open={Boolean(selected)} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{selected?.title}</DialogTitle>
            <DialogDescription>{selected?.cityCountry} · {selected?.specs}</DialogDescription>
          </DialogHeader>
          {selected && (
            <div className="space-y-4 text-xs">
              <div className="rounded-lg border bg-muted/40 p-3.5 space-y-1.5">
                <p className="font-semibold flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-[#593B8B]" />
                  {selected.installmentMonths}-Month Zero-Interest Pi Installment Plan
                </p>
                <p>
                  Monthly Installment:{" "}
                  <strong>{Math.round(selected.fullPricePi / selected.installmentMonths).toLocaleString()} π / month</strong>
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Button variant="outline" onClick={() => handleBuy(selected.id, "fractional", 1)}>
                  Buy Fractional (100 π)
                </Button>
                <Button className="bg-[#593B8B] text-white" onClick={() => handleBuy(selected.id, "full", 1)}>
                  Buy Full ({selected.fullPricePi.toLocaleString()} π)
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </TeosPageShell>
  )
}
