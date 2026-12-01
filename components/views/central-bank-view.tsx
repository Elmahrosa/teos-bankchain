"use client"

import { useState } from "react"
import Link from "next/link"
import { TeosPageShell } from "@/components/teos-page-shell"
import { bankingStore, useBankingStore } from "@/lib/banking-store"
import { useLiveMarket } from "@/hooks/use-live-market"
import { FinancialDisclaimer } from "@/components/financial-disclaimer"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Landmark, Globe, ShieldCheck, Send } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

const TARGET_CORRIDORS = ["Egypt", "UAE", "USA", "Saudi Arabia", "Indonesia", "Nigeria", "UK", "Singapore"]

const SOLUTIONS = [
  {
    title: "Sovereign CBDC & Pi Liquidity Bridge",
    desc: "Settle central bank liquidity corridors alongside Stellar Consensus & ISO-20022 compliance.",
    details: "Full ISO-20022 (pacs.008 / camt.054) messaging wrapper with Quantum ML-KEM-768 encryption and real-time AML telemetry.",
  },
  {
    title: "Government Humanitarian Aid Distribution",
    desc: "Direct zero-leakage citizen relief disbursements verified on-chain via ZK-KYC.",
    details: "Verify eligibility without storing raw citizen IDs; distribute Pi & stable-value vouchers straight to mobile Pi Wallets.",
  },
  {
    title: "Automated Digital VAT & Tax Settlement",
    desc: "Instant programmable tax withholding on verified merchant checkouts.",
    details: "Configurable regional treasury split contracts routing municipal & national settlements automatically.",
  },
]

export function CentralBankView() {
  const state = useBankingStore()
  const { telemetry } = useLiveMarket()
  const { toast } = useToast()

  const [country, setCountry] = useState("Egypt")
  const [institution, setInstitution] = useState("")
  const [contact, setContact] = useState("")
  const [learnMore, setLearnMore] = useState<(typeof SOLUTIONS)[0] | null>(null)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!institution.trim() || !contact.trim()) return
    const entry = bankingStore.submitCentralBankInquiry(country, institution, contact)
    setInstitution("")
    setContact("")
    toast({
      title: "Institutional Partnership Request Logged",
      description: `Reference ${entry.id} assigned for ${entry.institutionName} (${entry.country}).`,
    })
  }

  return (
    <TeosPageShell>
      <div className="space-y-6">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              <Landmark className="w-6 h-6 text-[#593B8B]" />
              TEOS Central Bank — Sovereign &amp; Institutional Portal
            </h1>
            <Badge className="bg-emerald-600 text-white">ISO-20022 + ZK-KYC</Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Sovereign settlement architecture with live platform telemetry and institutional partnership onboarding.
          </p>
        </div>

        {/* Real Platform Telemetry */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card>
            <CardContent className="pt-5">
              <p className="text-xs text-muted-foreground">Active Countries (Telemetry)</p>
              {telemetry && telemetry.realCountryCount > 0 ? (
                <p className="text-3xl font-bold mt-1 tabular-nums">{telemetry.realCountryCount} Active</p>
              ) : (
                <Link href="/login" className="text-sm font-semibold text-amber-600 dark:text-amber-400 underline block mt-2">
                  No data yet - Connect Pi Wallet
                </Link>
              )}
              <p className="text-[11px] text-muted-foreground mt-1">Target expansion: 50+ corridors</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-5">
              <p className="text-xs text-muted-foreground">Registered Pioneers</p>
              {telemetry && telemetry.realUserCount > 0 ? (
                <p className="text-3xl font-bold mt-1 text-[#593B8B] dark:text-[#c4a7f7] tabular-nums">
                  {telemetry.realUserCount.toLocaleString()}
                </p>
              ) : (
                <Link href="/login" className="text-sm font-semibold text-amber-600 dark:text-amber-400 underline block mt-2">
                  No data yet - Connect Pi Wallet
                </Link>
              )}
              <p className="text-[11px] text-muted-foreground mt-1">
                {telemetry && telemetry.activeVisitors > 0 ? `${telemetry.activeVisitors} live online now` : "Real platform telemetry"}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-5">
              <p className="text-xs text-muted-foreground">Settled Platform TVL</p>
              {telemetry && telemetry.realTvlPi > 0 ? (
                <p className="text-3xl font-bold mt-1 text-emerald-600 tabular-nums">
                  {telemetry.realTvlPi.toLocaleString()} π
                </p>
              ) : (
                <Link href="/login" className="text-sm font-semibold text-amber-600 dark:text-amber-400 underline block mt-2">
                  No data yet - Connect Pi Wallet
                </Link>
              )}
              <p className="text-[11px] text-muted-foreground mt-1">Verified real settlement volume</p>
            </CardContent>
          </Card>
        </div>

        {/* Supported Target Jurisdictions */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1">
            <Globe className="w-3.5 h-3.5" /> Priority Settlement Corridors:
          </span>
          {TARGET_CORRIDORS.map((c) => (
            <Badge key={c} variant="outline" className="text-xs">
              {c}
            </Badge>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 space-y-4">
            {SOLUTIONS.map((sol) => (
              <Card key={sol.title} className="border-[#593B8B]/20">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    {sol.title}
                  </CardTitle>
                  <CardDescription className="text-xs">{sol.desc}</CardDescription>
                </CardHeader>
                <CardContent>
                  <Button size="sm" variant="outline" className="min-h-11" onClick={() => setLearnMore(sol)}>
                    Learn More
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card className="lg:col-span-5 border-[#593B8B]/30">
            <CardHeader>
              <CardTitle className="text-base">Partner with TEOS</CardTitle>
              <CardDescription>For Ministries of Finance, Central Banks &amp; Commercial Institutions</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <form onSubmit={handleSubmit} className="space-y-3">
                <div>
                  <Label className="text-xs">Country / Jurisdiction</Label>
                  <Input className="min-h-11" value={country} onChange={(e) => setCountry(e.target.value)} required />
                </div>
                <div>
                  <Label className="text-xs">Institution Name</Label>
                  <Input
                    className="min-h-11"
                    placeholder="e.g., Nile Sovereign Monetary Authority"
                    value={institution}
                    onChange={(e) => setInstitution(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <Label className="text-xs">Official Contact (Pi Handle or Department Desk)</Label>
                  <Input
                    className="min-h-11"
                    placeholder="@treasury_director or +20..."
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    required
                  />
                </div>
                <Button type="submit" className="w-full min-h-12 bg-[#593B8B] hover:bg-[#492e75] text-white font-semibold">
                  <Send className="w-4 h-4 mr-1.5" /> Request Partnership
                </Button>
              </form>

              {state.v3.centralBankInquiries.length > 0 && (
                <div className="border-t pt-3 space-y-1.5 text-xs">
                  <p className="font-semibold">Submitted Institutional Inquiries</p>
                  {state.v3.centralBankInquiries.slice(0, 3).map((inq) => (
                    <div key={inq.id} className="rounded border p-2 flex justify-between">
                      <span>{inq.institutionName} ({inq.country})</span>
                      <Badge variant="outline">Logged</Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <FinancialDisclaimer extraText="Institutional CBDC corridors and sovereign partnerships are subject to local regulatory onboarding." />
      </div>

      <Dialog open={Boolean(learnMore)} onOpenChange={(o) => !o && setLearnMore(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{learnMore?.title}</DialogTitle>
            <DialogDescription>TEOS Sovereign Architecture Specification</DialogDescription>
          </DialogHeader>
          <p className="text-sm text-muted-foreground leading-relaxed">{learnMore?.details}</p>
        </DialogContent>
      </Dialog>
    </TeosPageShell>
  )
}
