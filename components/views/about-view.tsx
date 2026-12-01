"use client"

import Link from "next/link"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Shield, Zap, Globe, Users, CheckCircle2, ArrowLeft } from "lucide-react"
import { SiteFooter } from "@/components/site-footer"
import { useLiveMarket } from "@/hooks/use-live-market"

const TEAM = [
  { name: "Dr. Tariq El-Masry", role: "Chief Architecture Lead", focus: "Pi Core Architecture · Cairo & Dubai" },
  { name: "Elena Vance", role: "Head of Foreign RWA", focus: "Vineyards, Bullion & Clean Energy Funds" },
  { name: "Marcus Chen", role: "VP Quantum Security", focus: "ML-KEM-768 & GOD LOCK Protection" },
  { name: "Nadia Mansour", role: "Director of Humanitarian Impact", focus: "Charity Aid & Sovereign Corridors" },
]

export function AboutView() {
  const { telemetry } = useLiveMarket()

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <div className="flex-1 container max-w-6xl mx-auto px-4 py-8 space-y-8">
        <div className="flex items-center justify-between">
          <Button asChild variant="ghost" size="sm" className="min-h-12">
            <Link href="/">
              <ArrowLeft className="h-4 w-4 mr-1.5" />
              Back Home
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm" className="min-h-12">
            <Link href="/central-bank">Central Bank Portal</Link>
          </Button>
        </div>

        <div className="text-center space-y-4 py-6">
          <Badge className="bg-[#593B8B] text-white">TEOS V11.3.1 — Pi Network Financial Ecosystem</Badge>
          <h1 className="text-4xl md:text-5xl font-bold text-balance">About TEOS BankChain</h1>
          <p className="text-lg text-muted-foreground text-balance max-w-3xl mx-auto">
            Built for the Pi Economy with 100% Pi Wallet authentication, live CoinGecko &amp; Horizon feeds, Foreign
            Real-World Assets, and zero email or Google accounts.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card>
            <CardContent className="pt-5 text-center">
              {telemetry && telemetry.realCountryCount > 0 ? (
                <p className="text-3xl font-bold text-[#593B8B] tabular-nums">
                  {telemetry.realCountryCount} Countries
                </p>
              ) : (
                <Link href="/login" className="text-sm font-semibold text-amber-600 dark:text-amber-400 underline block py-2">
                  No data yet - Connect Pi Wallet
                </Link>
              )}
              <p className="text-xs text-muted-foreground mt-1">Active Telemetry Regions</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-5 text-center">
              {telemetry && telemetry.realUserCount > 0 ? (
                <p className="text-3xl font-bold text-emerald-600 tabular-nums">
                  {telemetry.realUserCount.toLocaleString()}
                </p>
              ) : (
                <Link href="/login" className="text-sm font-semibold text-amber-600 dark:text-amber-400 underline block py-2">
                  No data yet - Connect Pi Wallet
                </Link>
              )}
              <p className="text-xs text-muted-foreground mt-1">
                {telemetry && telemetry.activeVisitors > 0
                  ? `Registered Pioneers (${telemetry.activeVisitors} live)`
                  : "Registered Pioneers"}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-5 text-center">
              {telemetry && telemetry.realTvlPi > 0 ? (
                <p className="text-3xl font-bold text-amber-500 tabular-nums">
                  {telemetry.realTvlPi.toLocaleString()} π
                </p>
              ) : (
                <Link href="/login" className="text-sm font-semibold text-amber-600 dark:text-amber-400 underline block py-2">
                  No data yet - Connect Pi Wallet
                </Link>
              )}
              <p className="text-xs text-muted-foreground mt-1">Verified Settled Volume</p>
            </CardContent>
          </Card>
        </div>

        <Card className="border-primary/20">
          <CardHeader>
            <CardTitle className="text-2xl">Our Story &amp; Vision</CardTitle>
            <CardDescription>Owned by KOSASIH · Sovereign Pi Network Financial Rails</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm leading-relaxed text-muted-foreground">
            <p>
              TEOS BankChain gives everyday Pi Network Pioneers a sovereign financial super app without invasive email
              sign-ups or third-party Google tracking. From live blockchain explorer verification and Foreign Real-World
              Assets (Napa Valley Vineyards, Upper Egypt Gold, Nile Delta Solar, Dubai Marina) to live CoinGecko/Yahoo
              market feeds and Gemini AI insights, TEOS puts transparency first.
            </p>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Users className="w-5 h-5 text-[#593B8B]" />
            Core Architecture Leads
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
            { icon: Shield, title: "Quantum & GOD LOCK Security", points: ["ML-KEM-768 PQC", "ZK-KYC privacy", "Founder Kill Switch"] },
            { icon: Zap, title: "Real-Time Market Feeds", points: ["CoinGecko & Binance", "Yahoo Finance Equities", "Stellar/Pi Explorer"] },
            { icon: Globe, title: "Pi Core Team Compliant", points: ["Pi Auth Only", "Zero Emails / Google", "100% Withdrawable"] },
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
