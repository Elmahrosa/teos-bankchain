"use client"

import Link from "next/link"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Building2, Shield, Zap, Globe, Lock, Users, CheckCircle2, ArrowLeft } from "lucide-react"
import { SiteFooter } from "@/components/site-footer"

const TEAM = [
  { name: "Dr. Tariq El-Masry", role: "Founder & Chief Architect", focus: "Pi Core Architecture · Cairo & Dubai" },
  { name: "Elena Vance", role: "Head of Global RWA", focus: "Vineyards, Bullion & Clean Energy Funds" },
  { name: "Marcus Chen", role: "VP Quantum Security", focus: "ML-KEM-768 & GOD LOCK Protection" },
  { name: "Nadia Mansour", role: "Director of OMNI PI Impact", focus: "Humanitarian Aid & Central Bank Pilots" },
]

export function AboutView() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <div className="flex-1 container max-w-6xl mx-auto px-4 py-8 space-y-8">
        <div className="flex items-center justify-between">
          <Button asChild variant="ghost" size="sm">
            <Link href="/">
              <ArrowLeft className="h-4 w-4 mr-1.5" />
              Back Home
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/central-bank">Central Bank Portal</Link>
          </Button>
        </div>

        <div className="text-center space-y-4 py-6">
          <Badge className="bg-[#593B8B] text-white">TEOS V10 — Global Financial System</Badge>
          <h1 className="text-4xl md:text-5xl font-bold text-balance">About TEOS BankChain</h1>
          <p className="text-lg text-muted-foreground text-balance max-w-3xl mx-auto">
            The Bank of the Pi Economy. Trusted by 100,000+ Pioneers in 50 Countries with 10,000,000 Pi Total Value
            Locked, 100% Pi Wallet identity, and zero email or Google accounts.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card>
            <CardContent className="pt-5 text-center">
              <p className="text-3xl font-bold text-[#593B8B]">50 Countries</p>
              <p className="text-xs text-muted-foreground mt-1">Global Remittance &amp; ATM Network</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-5 text-center">
              <p className="text-3xl font-bold text-emerald-600">100,000+</p>
              <p className="text-xs text-muted-foreground mt-1">Verified Pi Network Pioneers</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-5 text-center">
              <p className="text-3xl font-bold text-amber-500">10,000,000 π</p>
              <p className="text-xs text-muted-foreground mt-1">Total Value Locked Across Vaults &amp; RWA</p>
            </CardContent>
          </Card>
        </div>

        <Card className="border-primary/20">
          <CardHeader>
            <CardTitle className="text-2xl">Our Story &amp; Vision</CardTitle>
            <CardDescription>Building institutional banking rails natively inside Pi Network</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm leading-relaxed text-muted-foreground">
            <p>
              TEOS BankChain began with a simple mission: give everyday Pi Network Pioneers a sovereign financial super
              app without invasive email sign-ups or third-party tracking. From instant cross-border remittances and
              Dark Blue + Gold virtual debit cards to tokenized Foreign Real-World Assets (Napa Valley Vineyards, Upper
              Egypt Gold, Nile Delta Solar, Dubai Marina), TEOS V10 unites DeFi yield, global commerce, AI wealth
              management, and humanitarian transparency.
            </p>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Users className="w-5 h-5 text-[#593B8B]" />
            Core Leadership Team
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {TEAM.map((m) => (
              <Card key={m.name}>
                <CardHeader className="pb-2">
                  <div className="w-10 h-10 rounded-full bg-[#0B1A3A] text-amber-400 font-bold flex items-center justify-center mb-2">
                    {m.name.slice(0, 2)}
                  </div>
                  <CardTitle className="text-base">{m.name}</CardTitle>
                  <CardDescription className="text-xs font-semibold text-[#593B8B]">{m.role}</CardDescription>
                </CardHeader>
                <CardContent className="text-xs text-muted-foreground">{m.focus}</CardContent>
              </Card>
            ))}
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-5">
          {[
            { icon: Shield, title: "Quantum & GOD LOCK Security", points: ["ML-KEM-768 PQC", "ZK-KYC privacy", "24h Emergency Freeze"] },
            { icon: Zap, title: "Instant Pi Utility", points: ["Shop, Travel & Bill Pay", "Pi <-> USDT/BTC/ETH", "AI Trading Bots"] },
            { icon: Globe, title: "Pi Core Team Compliant", points: ["Pi Auth Only", "Zero Emails / Google", "OpenAPI 3.1"] },
          ].map((sec) => (
            <Card key={sec.title}>
              <CardHeader className="pb-2">
                <sec.icon className="h-5 w-5 text-[#593B8B] mb-1" />
                <CardTitle className="text-base">{sec.title}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-1.5 text-xs">
                {sec.points.map((p) => (
                  <div key={p} className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{p}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
      <SiteFooter />
    </div>
  )
}
