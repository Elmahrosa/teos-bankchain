"use client"

import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Shield, Zap, Globe, CheckCircle2, ArrowLeft } from "lucide-react"
import { SiteFooter } from "@/components/site-footer"
import { useLiveMarket } from "@/hooks/use-live-market"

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
          <Badge className="bg-primary text-primary-foreground">TEOS V11.3.1 — Pi Network Financial Ecosystem</Badge>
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
                <p className="text-3xl font-bold text-accent tabular-nums">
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
              <p className="text-xs text-muted-foreground mt-1">Registered Pioneers</p>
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

        <div className="grid md:grid-cols-3 gap-5">
          {[
            { icon: Shield, title: "Quantum & GOD LOCK Security", points: ["ML-KEM-768 PQC", "ZK-KYC privacy", "Founder Kill Switch"] },
            { icon: Zap, title: "Real-Time Market Feeds", points: ["CoinGecko & Binance", "Yahoo Finance Equities", "Stellar/Pi Explorer"] },
            { icon: Globe, title: "Pi-Native by Design", points: ["Pi Auth Only", "No email or Google accounts", "Pi wallet settlement"] },
          ].map((sec) => (
            <Card key={sec.title}>
              <CardHeader className="pb-2">
                <sec.icon className="h-5 w-5 text-accent mb-1" />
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
