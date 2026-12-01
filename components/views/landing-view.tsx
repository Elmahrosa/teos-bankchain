"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { motion } from "motion/react"
import { useTheme } from "next-themes"
import { useAuth } from "@/contexts/auth-context"
import { useBankingStore } from "@/lib/banking-store"
import { useLiveMarket } from "@/hooks/use-live-market"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { SiteFooter } from "@/components/site-footer"
import { LiveActivityFeed } from "@/components/live-activity-feed"
import { PiConverterWidget } from "@/components/pi-converter-widget"
import { FinancialDisclaimer } from "@/components/financial-disclaimer"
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
  Wallet,
  Play,
  Search,
  Sun,
  Moon,
  TrendingUp,
  ShoppingBag,
  Plane,
  Coins,
  Landmark,
  Download,
  RefreshCw,
} from "lucide-react"

const QUICK_ROUTES = [
  { label: "RWA", href: "/rwa" },
  { label: "Exchange", href: "/exchange" },
  { label: "Shop", href: "/shop" },
  { label: "Travel", href: "/travel" },
  { label: "Staking", href: "/staking" },
  { label: "Stocks", href: "/stocks" },
  { label: "Real Estate", href: "/real-estate" },
  { label: "TEOS IPO", href: "/ipo" },
]

export function LandingView() {
  const router = useRouter()
  const { enterDemoMode, isAuthenticated } = useAuth()
  const state = useBankingStore()
  const { market, marketLoading, telemetry, retryMarket } = useLiveMarket()
  const { resolvedTheme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [showPwaBanner, setShowPwaBanner] = useState(true)

  useEffect(() => {
    setMounted(true)
  }, [])

  const handleTryDemo = () => {
    enterDemoMode()
    router.push("/client-dashboard")
  }

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    const q = searchQuery.trim().toLowerCase()
    if (!q) return
    if (q.includes("rwa") || q.includes("gold") || q.includes("vineyard")) router.push("/rwa")
    else if (q.includes("shop") || q.includes("iphone") || q.includes("market")) router.push("/shop")
    else if (q.includes("travel") || q.includes("flight") || q.includes("hotel")) router.push("/travel")
    else if (q.includes("exchange") || q.includes("swap") || q.includes("usdt")) router.push("/exchange")
    else if (q.includes("stak") || q.includes("vault")) router.push("/staking")
    else if (q.includes("stock") || q.includes("aapl") || q.includes("tsla")) router.push("/stocks")
    else if (q.includes("estate") || q.includes("property")) router.push("/real-estate")
    else if (q.includes("ipo") || q.includes("coin")) router.push("/ipo")
    else if (q.includes("dao") || q.includes("vote")) router.push("/dao")
    else if (q.includes("card") || q.includes("visa")) router.push("/card")
    else router.push("/client-dashboard")
  }

  const piUsd = market?.pi?.price ?? market?.piUsd ?? null
  const piChange = market?.pi?.change24hPct ?? market?.piChange24hPct ?? null
  const piSource = market?.pi?.source || market?.piSource || "Offline"
  const paxgGramUsd = market?.paxg?.pricePerGram ?? market?.goldUsdPerGram ?? null
  const paxgSource = market?.paxg?.source || market?.goldSource || "Offline"
  const marketMode = market?.mode || (piUsd !== null ? "Server" : "Offline")
  const btcQuote = market?.crypto?.find((c) => c.symbol === "BTC")
  const aaplQuote = market?.stocks?.find((s) => s.symbol === "AAPL")
  const realUsers = telemetry?.realUserCount ?? 0
  const realCountries = telemetry?.realCountryCount ?? 0
  const realTvl = telemetry?.realTvlPi ?? 0
  const onlineNow = telemetry?.activeVisitors ?? 0
  const isCached = market?.status === "CACHED"
  const isOffline = market?.status === "OFFLINE" || (!marketLoading && piUsd === null)
  const lastUpdatedTime = (market?.pi?.updatedAt || market?.updatedAt)
    ? new Date(market?.pi?.updatedAt || market!.updatedAt).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
      })
    : null

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Live Market Ticker Bar */}
      <div className="bg-[#0B1A3A] text-white text-xs py-1.5 px-4 overflow-hidden border-b border-white/10">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4 tabular-nums">
            <span className="font-semibold text-amber-400 inline-flex items-center gap-2">
              Pi:{" "}
              {piUsd !== null ? (
                `$${piUsd.toFixed(4)} USD`
              ) : marketLoading ? (
                "Loading..."
              ) : (
                <>
                  <span>Unavailable -</span>
                  <button
                    type="button"
                    onClick={retryMarket}
                    className="underline text-white hover:text-amber-300 font-semibold min-h-8 px-1"
                  >
                    [Retry]
                  </button>
                </>
              )}{" "}
              {piChange !== null && (
                <span className={piChange >= 0 ? "text-emerald-400" : "text-rose-400"}>
                  {piChange >= 0 ? "▲" : "▼"} {Math.abs(piChange).toFixed(2)}%
                </span>
              )}
            </span>
            <span>
              Gold:{" "}
              {paxgGramUsd !== null
                ? `$${paxgGramUsd.toFixed(2)}/g`
                : marketLoading
                  ? "Loading..."
                  : "Unavailable"}
            </span>
            <span>
              AAPL:{" "}
              {aaplQuote?.usdPrice
                ? `$${aaplQuote.usdPrice.toFixed(2)}`
                : marketLoading
                  ? "Loading..."
                  : "Unavailable"}
            </span>
            <span>
              BTC:{" "}
              {btcQuote?.usdPrice
                ? `$${btcQuote.usdPrice.toLocaleString()}`
                : marketLoading
                  ? "Loading..."
                  : "Unavailable"}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {isCached && (
              <Badge className="bg-amber-500/30 text-amber-200 border-amber-400/40 text-[10px]">
                Cached 30s ago
              </Badge>
            )}
            <Badge className="bg-emerald-600/30 text-emerald-300 border-emerald-400/40 text-[10px]">
              {isOffline
                ? "Source: Offline"
                : `Source: ${piSource} | Updated: ${lastUpdatedTime || "--:--:--"} | Mode: ${marketMode}`}
            </Badge>
          </div>
        </div>
      </div>

      {/* PWA Install Banner */}
      {showPwaBanner && (
        <div className="bg-[#593B8B]/10 border-b border-[#593B8B]/20 px-4 py-2 text-xs flex flex-wrap items-center justify-center gap-3">
          <Download className="w-3.5 h-3.5 text-[#593B8B]" />
          <span className="font-medium">Install TEOS App to your Home Screen for offline Pi QR &amp; instant banking</span>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              className="h-7 text-xs"
              onClick={() => {
                setShowPwaBanner(false)
                handleTryDemo()
              }}
            >
              Install / Open App
            </Button>
            <button onClick={() => setShowPwaBanner(false)} className="text-muted-foreground hover:text-foreground text-xs px-1">
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Top Header */}
      <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <span className="w-9 h-9 rounded-xl bg-[#0B1A3A] flex items-center justify-center shadow-sm">
              <Building2 className="h-5 w-5 text-amber-400" />
            </span>
            <div>
              <span className="font-bold text-base tracking-tight block leading-none">TEOS BankChain</span>
              <span className="text-[11px] text-muted-foreground">Global Financial System V11.3.1</span>
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-5 text-sm font-medium text-muted-foreground">
            <Link href="/rwa" className="hover:text-foreground transition-colors">
              RWA Market
            </Link>
            <Link href="/exchange" className="hover:text-foreground transition-colors">
              Exchange
            </Link>
            <Link href="/shop" className="hover:text-foreground transition-colors">
              Shop
            </Link>
            <Link href="/stocks" className="hover:text-foreground transition-colors">
              Stocks
            </Link>
            <Link href="/ipo" className="hover:text-foreground transition-colors">
              TEOS IPO
            </Link>
            <Link href="/central-bank" className="hover:text-foreground transition-colors">
              Central Bank
            </Link>
            <Link href="/about" className="hover:text-foreground transition-colors">
              About
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            {mounted && (
              <Button
                variant="ghost"
                size="icon"
                className="h-10 w-10"
                onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
                aria-label="Toggle Light/Dark Mode"
              >
                {resolvedTheme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleTryDemo}
              className="hidden sm:inline-flex min-h-10 px-3 font-semibold border-2 border-[#0B1A3A] text-[#0B1A3A] dark:border-amber-400 dark:text-amber-300"
            >
              <Play className="w-3.5 h-3.5 mr-1.5 fill-current" />
              Try Demo
            </Button>
            <Button asChild size="sm" className="min-h-10 px-4 font-semibold bg-[#593B8B] hover:bg-[#492e75] text-white">
              <Link href={isAuthenticated ? "/client-dashboard" : "/login"}>
                <Wallet className="w-4 h-4 mr-1.5" />
                {isAuthenticated ? "Dashboard" : "Login with Pi"}
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* V11.3.1 Hero Section */}
        <section className="relative overflow-hidden border-b border-border bg-gradient-to-br from-[#0B1A3A] via-[#172852] to-[#3B2364] text-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="lg:col-span-7 space-y-6"
            >
              <div className="flex flex-wrap items-center gap-2">
                <Badge className="bg-amber-400 text-[#0B1A3A] font-bold px-3 py-1 text-xs">
                  Pi Core Team Compliant · Pi Auth Only
                </Badge>
                <Badge variant="outline" className="border-emerald-400/50 bg-emerald-500/20 text-emerald-200 px-3 py-1 text-xs">
                  <ShieldCheck className="w-3.5 h-3.5 mr-1" />
                  TEOS V11.3.1 COMPLETE
                </Badge>
              </div>

              <h1 className="text-3xl sm:text-5xl font-bold tracking-tight leading-tight">
                The Bank of the <span className="text-amber-400">Pi Economy</span>.{" "}
                {realUsers > 0 && realCountries > 0 ? (
                  <>
                    Trusted by <span className="tabular-nums">{realUsers}</span> Pioneers in{" "}
                    <span className="tabular-nums">{realCountries}</span> Countries.
                  </>
                ) : (
                  "Trusted by Pioneers Worldwide. Connect Pi Wallet to see live stats."
                )}
              </h1>

              <p className="text-base sm:text-lg text-slate-200 leading-relaxed max-w-2xl">
                Trade Real-World Assets (Napa Valley, Upper Egypt Gold, Nile Solar, Dubai Marina), Swap Crypto,
                Trade Stocks, Stake with Smart Contracts, and vote in the TEOS DAO — secured by Pi Network SDK.
              </p>

              {/* Hero CTAs: Login with Pi Wallet + Try Demo as @demo_user */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
                <Button
                  asChild
                  size="lg"
                  className="min-h-12 h-12 px-7 text-base font-bold bg-[#593B8B] hover:bg-[#492e75] text-white border border-white/20"
                >
                  <Link href="/login">
                    <Wallet className="w-4 h-4 mr-2" />
                    Launch App with Pi
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Link>
                </Button>
                <Button
                  type="button"
                  size="lg"
                  onClick={handleTryDemo}
                  className="min-h-12 h-12 px-7 text-base font-bold bg-white hover:bg-slate-100 text-[#0B1A3A] border-2 border-[#0B1A3A]"
                >
                  <Play className="w-4 h-4 mr-2 fill-current" />
                  Try Demo as @demo_user
                </Button>
              </div>

              {/* Homepage Super Search Bar */}
              <form onSubmit={handleSearch} className="pt-2 space-y-2 max-w-xl">
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <Input
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search RWA, Shop, Exchange, Travel, Staking, Stocks, IPO..."
                      className="pl-9 min-h-12 bg-white text-slate-900 placeholder:text-slate-500 border-0"
                    />
                  </div>
                  <Button type="submit" className="min-h-12 px-5 bg-amber-400 hover:bg-amber-500 text-[#0B1A3A] font-bold">
                    Go
                  </Button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_ROUTES.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/20 text-xs font-medium text-white transition-colors"
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              </form>
            </motion.div>

            {/* Right Hero Card: Real Live Telemetry & Market API */}
            <div className="lg:col-span-5 space-y-4">
              <Card className="bg-white/10 backdrop-blur border-white/20 text-white">
                <CardHeader className="pb-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <CardTitle className="text-base">Live Pi Market &amp; Platform Telemetry</CardTitle>
                    <div className="flex items-center gap-1.5">
                      {isCached && (
                        <Badge className="bg-amber-400 text-[#0B1A3A] text-[10px] font-bold">
                          Cached 30s ago
                        </Badge>
                      )}
                      <Badge className="bg-emerald-500 text-white text-xs tabular-nums">
                        {onlineNow > 0 ? `${onlineNow} Online` : "Live Telemetry"}
                      </Badge>
                    </div>
                  </div>
                  <CardDescription className="text-slate-200 text-xs">
                    Dual Mode: {marketMode} · {market?.status || (marketLoading ? "LOADING" : "OFFLINE")}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="rounded-xl bg-black/30 p-4 border border-white/10 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs text-slate-300">Live Pi Network Price</p>
                      {isCached && (
                        <span className="text-[11px] font-semibold text-amber-300">Cached 30s ago</span>
                      )}
                    </div>
                    {marketLoading && piUsd === null ? (
                      <div className="flex items-center justify-between gap-3 py-1">
                        <p className="text-sm font-semibold text-slate-200">Loading live Pi price...</p>
                        <Button
                          type="button"
                          size="sm"
                          onClick={retryMarket}
                          className="min-h-12 bg-amber-400 hover:bg-amber-500 text-[#0B1A3A] font-bold"
                        >
                          <RefreshCw className="w-4 h-4 mr-1.5 animate-spin" />
                          Retry
                        </Button>
                      </div>
                    ) : !isOffline && piUsd !== null ? (
                      <>
                        <p className="text-3xl font-bold tabular-nums text-amber-400">
                          ${piUsd.toFixed(4)} USD
                        </p>
                        <p className="text-xs text-slate-300">
                          24h Change:{" "}
                          {piChange !== null ? (
                            <span className={piChange >= 0 ? "text-emerald-300 font-semibold" : "text-rose-300 font-semibold"}>
                              {piChange >= 0 ? "+" : ""}
                              {piChange.toFixed(2)}%
                            </span>
                          ) : (
                            "Unavailable"
                          )}
                        </p>
                        <p className="text-[11px] text-slate-300">
                          Source: {piSource} | Updated: {lastUpdatedTime || "--:--:--"} | Mode: {marketMode}
                        </p>
                      </>
                    ) : (
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <p className="text-lg font-bold text-rose-300">Unavailable</p>
                            <p className="text-[11px] text-slate-300">Source: Offline</p>
                          </div>
                          <Button
                            type="button"
                            onClick={retryMarket}
                            className="min-h-12 bg-amber-400 hover:bg-amber-500 text-[#0B1A3A] font-bold"
                          >
                            <RefreshCw className="w-4 h-4 mr-2" />
                            Retry
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="rounded-lg bg-white/10 p-3 border border-white/10">
                      <p className="text-slate-300">Settled Pi TVL (DB)</p>
                      {realTvl > 0 ? (
                        <p className="text-sm font-bold tabular-nums mt-0.5">{realTvl.toLocaleString()} π</p>
                      ) : (
                        <Link href="/login" className="text-xs font-semibold text-amber-300 underline block mt-1">
                          No data yet - Connect Pi Wallet
                        </Link>
                      )}
                    </div>

                    <div className="rounded-lg bg-white/10 p-3 border border-white/10">
                      <p className="text-slate-300">Countries Active</p>
                      {realCountries > 0 ? (
                        <p className="text-sm font-bold tabular-nums mt-0.5">{realCountries}</p>
                      ) : (
                        <Link href="/login" className="text-xs font-semibold text-amber-300 underline block mt-1">
                          No data yet - Connect Pi Wallet
                        </Link>
                      )}
                    </div>

                    <div className="rounded-lg bg-white/10 p-3 border border-white/10">
                      <p className="text-slate-300">Verified Pioneers</p>
                      {realUsers > 0 ? (
                        <p className="text-sm font-bold tabular-nums mt-0.5">{realUsers}</p>
                      ) : (
                        <Link href="/login" className="text-xs font-semibold text-amber-300 underline block mt-1">
                          No data yet - Connect Pi Wallet
                        </Link>
                      )}
                    </div>

                    <div className="rounded-lg bg-white/10 p-3 border border-white/10">
                      <p className="text-slate-300">Gold Price (PAXG)</p>
                      {paxgGramUsd !== null ? (
                        <>
                          <p className="text-sm font-bold tabular-nums mt-0.5 text-amber-300">
                            ${paxgGramUsd.toFixed(2)}/g
                          </p>
                          <p className="text-[10px] text-slate-300 mt-0.5 truncate">
                            Source: {paxgSource} | Updated: {lastUpdatedTime || "--:--:--"} | Mode: {marketMode}
                          </p>
                        </>
                      ) : marketLoading ? (
                        <p className="text-xs text-slate-200 mt-1">Loading...</p>
                      ) : (
                        <div className="mt-1 space-y-0.5">
                          <button
                            type="button"
                            onClick={retryMarket}
                            className="text-xs font-semibold text-rose-300 underline block text-left"
                          >
                            Unavailable - [Retry]
                          </button>
                          <p className="text-[10px] text-slate-400">Source: Offline</p>
                        </div>
                      )}
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-300 leading-snug">
                    TEOS is not a bank. Pi is not fiat. Connect Pi Wallet for real funds or launch Demo Mode (not real money).
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
          <FinancialDisclaimer />
        </section>

        {/* Live Feed + Pi Converter */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5">
              <LiveActivityFeed />
            </div>
            <div className="lg:col-span-7">
              <PiConverterWidget />
            </div>
          </div>
        </section>

        {/* Featured Real-World Assets */}
        <section className="border-t border-border bg-card/50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
                  Verified Real-World Assets (1 Token = 1 π)
                </h2>
                <p className="text-sm text-muted-foreground">
                  Fractional ownership across USA vineyards, Upper Egypt certified gold, Nile Delta clean solar &amp; Dubai Marina real estate
                </p>
              </div>
              <Button asChild className="bg-[#593B8B] hover:bg-[#492e75] text-white min-h-10">
                <Link href="/rwa">
                  Explore RWA Marketplace <ArrowRight className="w-4 h-4 ml-1.5" />
                </Link>
              </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {state.rwaAssets.slice(0, 4).map((asset) => {
                const pct = Math.round((asset.soldTokens / asset.totalTokens) * 100)
                return (
                  <Link key={asset.id} href="/rwa" className="group">
                    <Card className="overflow-hidden h-full flex flex-col border-border transition-colors group-hover:border-[#593B8B]/60">
                      <div className="relative h-44 w-full bg-[#0B1A3A] overflow-hidden">
                        <img
                          src={asset.imageUrl || asset.fallbackUrl}
                          alt={asset.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-xs text-white">
                          <span className="font-semibold">{asset.category}</span>
                          <span className="font-bold text-emerald-300 tabular-nums">{asset.annualYieldPct}% APY</span>
                        </div>
                      </div>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-bold leading-snug line-clamp-1">{asset.title}</CardTitle>
                        <CardDescription className="text-xs">{asset.location}</CardDescription>
                      </CardHeader>
                      <CardContent className="pt-0 mt-auto text-xs flex items-center justify-between text-muted-foreground tabular-nums">
                        <span>{pct}% funded</span>
                        <span className="font-semibold text-[#593B8B] dark:text-[#c4a7f7]">Buy 1 π →</span>
                      </CardContent>
                    </Card>
                  </Link>
                )
              })}
            </div>
          </div>
        </section>

        {/* Super App Modules Directory */}
        <section className="border-t border-border bg-muted/30">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight">Explore TEOS V11.3.1 Super App Modules</h2>
                <p className="text-sm text-muted-foreground">
                  40+ banking, investing, shopping, AI banker, and Web3 modules powered by Pi Network
                </p>
              </div>
              <Button asChild variant="outline" className="min-h-10">
                <Link href="/leaderboard">View Pioneer Leaderboard</Link>
              </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { href: "/rwa", icon: Sprout, title: "RWA Market", sub: "Napa Valley USA, Upper Egypt Gold, Nile Solar & Dubai Marina tokens" },
                { href: "/exchange", icon: Coins, title: "TEOS Exchange", sub: "Swap Pi <-> USDT, BTC, ETH, USD, EUR with 0.1% transparent fee" },
                { href: "/shop", icon: ShoppingBag, title: "TEOS Shop", sub: "Electronics, merch & merchant products paid directly with Pi" },
                { href: "/travel", icon: Plane, title: "TEOS Travel", sub: "Book Cairo -> Dubai flights, hotels & 2 Pi travel insurance" },
                { href: "/stocks", icon: TrendingUp, title: "Global Stocks & Gold", sub: "AAPL, TSLA, NVDA, Physical Gold Vault & Foreign Real Estate" },
                { href: "/card", icon: CreditCard, title: "TEOS VISA Card", sub: "Dark Blue + Gold virtual debit card with instant freeze & limits" },
                { href: "/ai-trading", icon: Bot, title: "AI Bots & Metaverse", sub: "Auto-earning Pi bots, Copy Trading & 3D Virtual Bank Branch" },
                { href: "/ipo", icon: Landmark, title: "TEOS IPO & DAO", sub: "Own TEOS Coins, vote in governance & join Pi Launchpad projects" },
                { href: "/learn", icon: GraduationCap, title: "Pi Academy", sub: "4 interactive tracks, quizzes, +2 Pi rewards & NFT certificates" },
                { href: "/impact", icon: HeartHandshake, title: "OMNI PI Impact", sub: "Transparent humanitarian aid across Gaza, Egypt & Africa" },
                { href: "/security", icon: Lock, title: "TEOS Shield 2.0", sub: "Quantum security score, trusted devices & 24h emergency lock" },
                { href: "/developers", icon: Code2, title: "Pi Developer Portal", sub: "10,000 free API calls/month + OpenAPI 3.1 + Central Bank APIs" },
              ].map((card) => (
                <Link key={card.href} href={card.href} className="group">
                  <Card className="h-full transition-colors group-hover:border-[#593B8B]/60">
                    <CardHeader>
                      <card.icon className="w-6 h-6 text-[#593B8B] mb-2" />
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
