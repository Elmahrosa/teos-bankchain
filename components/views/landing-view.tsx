"use client"

import Link from "next/link"
import { motion } from "motion/react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { SiteFooter } from "@/components/site-footer"
import {
  Building2,
  ShieldCheck,
  Globe,
  Bot,
  CreditCard,
  Lock,
  GraduationCap,
  Sprout,
  HeartHandshake,
  Code2,
  ArrowRight,
  WifiOff,
  Leaf,
  Wallet,
  FileText,
} from "lucide-react"

export function LandingView() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Top Bar: Login with Pi ONLY */}
      <header className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center shadow-sm">
              <Building2 className="h-5 w-5 text-primary-foreground" />
            </span>
            <div>
              <span className="font-bold text-base tracking-tight block leading-none">TEOS BankChain</span>
              <span className="text-[11px] text-muted-foreground">Verified Pi Ecosystem App</span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-muted-foreground">
            <Link href="/whitepaper" className="hover:text-foreground transition-colors">
              Whitepaper
            </Link>
            <Link href="/developers" className="hover:text-foreground transition-colors">
              Developers
            </Link>
            <Link href="/learn" className="hover:text-foreground transition-colors">
              Pi University
            </Link>
            <Link href="/rwa" className="hover:text-foreground transition-colors">
              RWA Marketplace
            </Link>
            <Link href="/impact" className="hover:text-foreground transition-colors">
              Social Impact
            </Link>
            <Link href="/terms" className="hover:text-foreground transition-colors">
              Legal
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            <Badge
              variant="outline"
              className="hidden sm:inline-flex border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-xs"
            >
              <ShieldCheck className="w-3.5 h-3.5 mr-1" />
              Verified Pi Ecosystem App
            </Badge>
            <Button asChild size="sm" className="h-9 px-4 font-semibold">
              <Link href="/login">
                <Wallet className="w-4 h-4 mr-1.5" />
                Login with Pi
              </Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1">
        <section className="relative overflow-hidden border-b border-border bg-gradient-to-b from-primary/10 via-background to-background">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="max-w-3xl space-y-6"
            >
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="secondary" className="bg-primary/15 text-primary border-primary/30 px-3 py-1 text-xs">
                  Pi Core Team Compliant · Pi Auth Only
                </Badge>
                <Badge
                  variant="outline"
                  className="border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 px-3 py-1 text-xs"
                >
                  Verified Pi Ecosystem App
                </Badge>
              </div>

              <h1 className="text-3xl sm:text-5xl font-bold tracking-tight leading-tight">
                The World&apos;s First <span className="text-primary">Pi-Powered</span> Global Banking Layer
              </h1>

              <p className="text-base sm:text-lg text-muted-foreground leading-relaxed max-w-2xl">
                Unified multi-currency ledger across EGP, USD, SAR, and Pi Network Mainnet. Built with &lt;3 second
                cross-border settlement, AES-256-GCM + ML-KEM-768 quantum encryption, GOD LOCK protection, and AI
                Treasury Autopilot.
              </p>

              {/* Hero CTAs: Login with Pi Wallet + Explore as Guest ONLY */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Button asChild size="lg" className="h-12 px-7 text-base font-semibold">
                  <Link href="/login">
                    <Wallet className="w-4 h-4 mr-2" />
                    Login with Pi Wallet
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Link>
                </Button>
                <Button asChild variant="outline" size="lg" className="h-12 px-6 text-sm bg-card">
                  <Link href="/whitepaper">
                    <FileText className="w-4 h-4 mr-2" />
                    Explore as Guest — View Whitepaper
                  </Link>
                </Button>
                <Button asChild variant="ghost" size="lg" className="h-12 px-4 text-sm">
                  <Link href="/impact">Impact</Link>
                </Button>
                <Button asChild variant="ghost" size="lg" className="h-12 px-4 text-sm">
                  <Link href="/developers">Developers</Link>
                </Button>
              </div>

              {/* Live Pool Metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-6">
                {[
                  { label: "Total Pi Locked", value: "482,950 π" },
                  { label: "Cross-Border Speed", value: "< 2.4 sec" },
                  { label: "Settlement Fee", value: "< $0.01" },
                  { label: "Merchants Served", value: "1,428+" },
                ].map((stat) => (
                  <div key={stat.label} className="rounded-xl border bg-card/80 px-4 py-3">
                    <p className="text-xs text-muted-foreground">{stat.label}</p>
                    <p className="text-lg sm:text-xl font-bold tabular-nums mt-0.5">{stat.value}</p>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        </section>

        {/* Core Architecture Pillars */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-8">
          <div className="max-w-2xl space-y-2">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Military-Grade Banking Meets Pi Ecosystem Compliance
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground">
              Designed exclusively for Pi Network Pioneers across Egypt, Saudi Arabia, Indonesia, and global markets —
              zero emails, zero passwords, 100% Pi Wallet identity.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              {
                icon: Globe,
                title: "<3s Cross-Border EGP → Pi → SAR",
                desc: "Instant Pi-bridged remittance between Egypt and Saudi corridors under $0.01 with real-time 4-step tracking.",
              },
              {
                icon: Lock,
                title: "Quantum Security & GOD LOCK",
                desc: "AES-256-GCM + ML-KEM-768 hybrid encryption, Pi KYC verification, and 3-way approval on >50k EGP or >500 Pi.",
              },
              {
                icon: Bot,
                title: "AI Treasury, Anti-Fraud & Advisor",
                desc: "60s treasury pool rebalancing, real-time 0–100 fraud freeze protection, AML Bot, and trilingual Voice Banking.",
              },
              {
                icon: CreditCard,
                title: "Tokenized One-Time Virtual Cards",
                desc: "1-click freeze, biometric PAN reveal, disposable e-commerce card numbers, and merchant category locks.",
              },
              {
                icon: WifiOff,
                title: "Offline QR / NFC & AR Spatial Wallet",
                desc: "Cryptographically signed offline Pi transfers with satellite delayed sync plus interactive 3D AR balance view.",
              },
              {
                icon: Leaf,
                title: "Carbon-Positive Pi Rail",
                desc: "Every low-energy Pi settlement tracks real CO2 savings and mints a verified Green Banking Carbon Score.",
              },
            ].map((item) => (
              <Card key={item.title} className="bg-card">
                <CardHeader className="pb-2">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-2">
                    <item.icon className="w-5 h-5 text-primary" />
                  </div>
                  <CardTitle className="text-base">{item.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-sm leading-relaxed">{item.desc}</CardDescription>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* Phase 3 Open Ecosystem Navigation Cards */}
        <section className="border-t border-border bg-muted/30">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-6">
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight">Explore the TEOS &amp; Pi Ecosystem</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                {
                  href: "/developers",
                  icon: Code2,
                  title: "Pi Developer Portal",
                  sub: "10,000 free API calls/mo tied to your Pi Username + OpenAPI 3.1 docs",
                },
                {
                  href: "/learn",
                  icon: GraduationCap,
                  title: "Pi University & Academy",
                  sub: "Interactive courses, quizzes, Pi rewards & verifiable NFT certificates",
                },
                {
                  href: "/rwa",
                  icon: Sprout,
                  title: "RWA Tokenization",
                  sub: "Fractional Luragung rice fields, Egyptian gold & Nile solar with Pi",
                },
                {
                  href: "/impact",
                  icon: HeartHandshake,
                  title: "OMNI PI Social Impact",
                  sub: "Public verifiable Pi donations funding meals and community clinics",
                },
              ].map((card) => (
                <Link key={card.href} href={card.href} className="group">
                  <Card className="h-full transition-colors group-hover:border-primary/50">
                    <CardHeader>
                      <card.icon className="w-6 h-6 text-primary mb-2" />
                      <CardTitle className="text-base flex items-center justify-between">
                        {card.title}
                        <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:translate-x-0.5 transition-transform" />
                      </CardTitle>
                      <CardDescription className="text-xs leading-relaxed pt-1">{card.sub}</CardDescription>
                    </CardHeader>
                  </Card>
                </Link>
              ))}
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  )
}
