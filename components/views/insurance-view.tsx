"use client"

import { useState } from "react"
import { TeosPageShell } from "@/components/teos-page-shell"
import { bankingStore, useBankingStore, type InsurancePolicy } from "@/lib/banking-store"
import { ConfettiCelebration } from "@/components/confetti-celebration"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { ShieldCheck, FileWarning, Smartphone, Plane, Landmark } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

const INSURANCE_PRODUCTS = [
  {
    id: "ins_phone",
    name: "Phone Insurance",
    priceLabel: "3 π / month",
    premiumPi: 3,
    icon: Smartphone,
    coverage: "Covers cracked screen, liquid damage & theft protection up to 1,200 π.",
  },
  {
    id: "ins_travel",
    name: "Travel Insurance",
    priceLabel: "2 π / trip",
    premiumPi: 2,
    icon: Plane,
    coverage: "Covers flight delay (>3h), lost luggage & emergency medical up to 2,500 π.",
  },
  {
    id: "ins_rwa",
    name: "RWA Asset Insurance",
    priceLabel: "5 π / month",
    premiumPi: 5,
    icon: Landmark,
    coverage: "Covers Foreign RWA principal protection with 100% smart-escrow refund guarantee.",
  },
]

export function InsuranceView() {
  const state = useBankingStore()
  const { toast } = useToast()
  const [claimPolicy, setClaimPolicy] = useState<InsurancePolicy | null>(null)
  const [claimDesc, setClaimDesc] = useState("")
  const [photoName, setPhotoName] = useState("damage-report.jpg")
  const [showConfetti, setShowConfetti] = useState(false)

  const handleBuy = (prod: (typeof INSURANCE_PRODUCTS)[0]) => {
    try {
      const pol = bankingStore.buyInsurancePolicy(prod.name, prod.premiumPi, prod.coverage)
      setShowConfetti(true)
      toast({ title: "Policy Activated!", description: `${pol.productName} valid until ${pol.expiryDate}` })
    } catch (err: any) {
      toast({ title: "Purchase Failed", description: err.message, variant: "destructive" })
    }
  }

  const handleSubmitClaim = (e: React.FormEvent) => {
    e.preventDefault()
    if (!claimPolicy || !claimDesc.trim()) return
    const clm = bankingStore.submitInsuranceClaim(claimPolicy.id, claimDesc, photoName)
    setClaimPolicy(null)
    setClaimDesc("")
    toast({ title: "Claim Submitted — Pending Review", description: `Claim ${clm.id} routed to Founder & Underwriting AI.` })
  }

  return (
    <TeosPageShell>
      <ConfettiCelebration active={showConfetti} onComplete={() => setShowConfetti(false)} />

      <div className="space-y-6">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              <ShieldCheck className="w-6 h-6 text-[#593B8B]" />
              TEOS Insurance — Protect Everything with Pi
            </h1>
            <Badge className="bg-emerald-600 text-white">Instant Policy Issuance</Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Parametric &amp; photo-verified insurance policies paid directly in Pi.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {INSURANCE_PRODUCTS.map((prod) => {
            const Icon = prod.icon
            return (
              <Card key={prod.id} className="flex flex-col border-[#593B8B]/20">
                <CardHeader>
                  <div className="w-10 h-10 rounded-lg bg-[#593B8B]/10 flex items-center justify-center mb-2">
                    <Icon className="w-5 h-5 text-[#593B8B]" />
                  </div>
                  <CardTitle className="text-base">{prod.name}</CardTitle>
                  <CardDescription className="text-xs">{prod.coverage}</CardDescription>
                </CardHeader>
                <CardContent className="mt-auto space-y-3">
                  <p className="text-2xl font-bold text-[#593B8B] dark:text-[#c4a7f7]">{prod.priceLabel}</p>
                  <Button className="w-full bg-[#593B8B] hover:bg-[#492e75] text-white" onClick={() => handleBuy(prod)}>
                    Buy Insurance with Pi
                  </Button>
                </CardContent>
              </Card>
            )
          })}
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">My Active Policies ({state.v3.insurancePolicies.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {state.v3.insurancePolicies.map((pol) => (
              <div key={pol.id} className="rounded-lg border p-3.5 text-xs flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-sm">{pol.productName}</p>
                  <p className="text-muted-foreground">{pol.coverageSummary} · Expires: {pol.expiryDate}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge className={pol.status === "Active" ? "bg-emerald-600 text-white" : "bg-amber-500 text-white"}>
                    {pol.status}
                  </Badge>
                  <Button size="sm" variant="outline" onClick={() => setClaimPolicy(pol)}>
                    <FileWarning className="w-3.5 h-3.5 mr-1" /> File Claim
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {state.v3.insuranceClaims.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Submitted Claims</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              {state.v3.insuranceClaims.map((c) => (
                <div key={c.id} className="rounded-lg border p-3 flex items-center justify-between">
                  <div>
                    <p className="font-semibold">{c.policyName} · Photo: {c.photoName}</p>
                    <p className="text-muted-foreground">{c.description}</p>
                  </div>
                  <Badge variant="outline">{c.status}</Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        )}
      </div>

      <Dialog open={Boolean(claimPolicy)} onOpenChange={(o) => !o && setClaimPolicy(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>File Insurance Claim — {claimPolicy?.productName}</DialogTitle>
            <DialogDescription>Attach photo evidence and describe the incident for rapid AI review.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmitClaim} className="space-y-3">
            <div>
              <Label className="text-xs">Upload Incident Photo</Label>
              <Input
                type="file"
                accept="image/*"
                onChange={(e) => setPhotoName(e.target.files?.[0]?.name || "incident-photo.jpg")}
              />
            </div>
            <div>
              <Label className="text-xs">Describe Problem</Label>
              <Textarea
                rows={3}
                placeholder="Explain what happened and estimated repair cost..."
                value={claimDesc}
                onChange={(e) => setClaimDesc(e.target.value)}
                required
              />
            </div>
            <Button type="submit" className="w-full bg-[#593B8B] text-white">
              Submit Claim (Pending Review)
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </TeosPageShell>
  )
}
