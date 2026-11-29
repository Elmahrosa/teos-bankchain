"use client"

import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { SiteFooter } from "@/components/site-footer"
import { ArrowLeft, ShieldCheck, Globe, Lock, Wallet, Cpu, Coins } from "lucide-react"

export function WhitepaperView() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <div className="container max-w-4xl mx-auto py-12 px-4 flex-1 space-y-8">
        <div className="flex items-center justify-between gap-4">
          <Button asChild variant="ghost" size="sm">
            <Link href="/">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Home
            </Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/login">
              <Wallet className="w-4 h-4 mr-1.5" />
              Login with Pi
            </Link>
          </Button>
        </div>

        <div className="space-y-3">
          <Badge className="bg-primary/15 text-primary border-primary/30">
            Official Architecture Whitepaper · Pi Ecosystem Edition
          </Badge>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
            TEOS BankChain: The Global Pi-Powered Financial Rail
          </h1>
          <p className="text-muted-foreground leading-relaxed">
            Technical specification for multi-currency double-entry settlement, quantum-resistant cryptography, AI
            Treasury Autopilot, and strict Pi Network Authentication compliance.
          </p>
        </div>

        <Card className="border-emerald-500/30 bg-emerald-500/5">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-600" />
              Authentication &amp; Pi Core Team Ecosystem Compliance
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm leading-relaxed space-y-2">
            <p className="font-semibold text-foreground">
              Authentication: TEOS uses Pi Network Authentication exclusively, in full compliance with Pi Core Team
              Ecosystem Rules. No Google, No Email, No External Auth.
            </p>
            <p className="text-muted-foreground">
              Every Pioneer signs in natively via Pi Browser (`Pi.authenticate([&apos;username&apos;, &apos;payments&apos;,
              &apos;wallet_address&apos;])`), verified server-side against `https://api.minepi.com/v2/me` and bound to
              an `httpOnly` HMAC-SHA256 session. Zero email addresses, zero passwords, and zero third-party social logins
              are collected.
            </p>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Globe className="w-4 h-4 text-primary" />
                &lt;3 Second Cross-Border Settlement
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground leading-relaxed">
              Corridor `EGP → Pi → SAR` bridges Egyptian Pounds into Saudi Riyals in under 3 seconds at &lt;$0.01 cost,
              logging immutable double-entry SHA-256 hash-chained records.
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Lock className="w-4 h-4 text-primary" />
                Quantum Security &amp; GOD LOCK
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground leading-relaxed">
              Sensitive envelopes use AES-256-GCM + ML-KEM-768 post-quantum cryptography. High-value movements (&gt;50k
              EGP or &gt;500 Pi) enforce 3-way GOD LOCK consensus plus real-time 0–100 Fraud AI scoring.
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Cpu className="w-4 h-4 text-primary" />
                AI Treasury Autopilot &amp; AML Bot
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground leading-relaxed">
              Continuous 60-second liquidity rebalancing (`EGP &lt; 20%` and `PI &gt; 40%` guardrails), trilingual
              Gemini AI Assistant (EN / AR / ID), and real-time AML structuring surveillance.
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Coins className="w-4 h-4 text-primary" />
                Phase 3 RWA, Academy &amp; Open API
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground leading-relaxed">
              Fractional Real-World Assets in Pi tokens, Pi University rewards, verifiable OMNI PI social impact
              donations, and OpenAPI 3.1 / ISO-20022 developer rails tied strictly to Pi Usernames.
            </CardContent>
          </Card>
        </div>
      </div>

      <SiteFooter />
    </div>
  )
}
