"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useTheme } from "next-themes"
import { useAuth } from "@/contexts/auth-context"
import { useBankingStore } from "@/lib/banking-store"
import { useLiveMarket } from "@/hooks/use-live-market"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { SiteFooter } from "@/components/site-footer"
import { LanguageSwitcher } from "@/components/language-switcher"
import { LiveActivityFeed } from "@/components/live-activity-feed"
import { PiConverterWidget } from "@/components/pi-converter-widget"
import { FinancialDisclaimer } from "@/components/financial-disclaimer"
import {
  ShieldCheck,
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
  Menu,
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

const NAV_LINKS = [
  { label: "RWA Market", href: "/rwa" },
  { label: "Exchange", href: "/exchange" },
  { label: "Shop", href: "/shop" },
  { label: "Stocks", href: "/stocks" },
  { label: "TEOS IPO", href: "/ipo" },
  { label: "Central Bank", href: "/central-bank" },
  { label: "About", href: "/about" },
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
  const [mobileOpen, setMobileOpen] = useState(false)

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
      {/* Live Market Strip */}
      <div className="border-b border-border bg-card/60 px-4 py-2 text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 font-mono">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 tabular-nums">
            <span className="inline-flex items-center gap-2 text-foreground">
              <span className="text-accent">Pi</span>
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
                    className="min-h-8 px-1 text-foreground underline decoration-accent underline-offset-4 hover:text-accent"
                  >
                    [Retry]
                  </button>
                </>
              )}
              {piChange !== null && (
                <span className={piChange >= 0 ? "text-primary" : "text-destructive"}>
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
          <div className="flex flex-wrap items-center gap-2">
            {isCached && (
              <Badge className="rounded-[2px] border-accent/40 bg-accent/10 text-[9px] font-normal text-foreground">
                Cached 30s ago
              </Badge>
            )}
            <Badge className="rounded-[2px] border-border bg-background/70 text-[9px] font-normal text-muted-foreground">
              {isOffline
                ? "Source: Offline"
                : `Source: ${piSource} | Updated: ${lastUpdatedTime || "--:--:--"} | Mode: ${marketMode}`}
            </Badge>
          </div>
        </div>
      </div>

      {/* PWA Install Banner */}
      {showPwaBanner && (
        <div className="border-b border-border bg-secondary/40 px-4 py-2.5 text-xs">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-3 text-center">
            <Download className="h-3.5 w-3.5 text-accent" />
            <span className="font-medium text-foreground">
              Install TEOS App to your Home Screen for offline Pi QR &amp; instant banking
            </span>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                className="h-8 rounded-[2px] border-accent/50 px-3 font-mono text-[0.6rem] uppercase tracking-[0.12em] text-accent hover:bg-accent hover:text-accent-foreground"
                onClick={() => {
                  setShowPwaBanner(false)
                  handleTryDemo()
                }}
              >
                Install / Open App
              </Button>
              <button
                onClick={() => setShowPwaBanner(false)}
                className="px-1 font-mono text-[0.6rem] uppercase tracking-[0.12em] text-muted-foreground hover:text-foreground"
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sticky Glass Header */}
      <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex shrink-0 items-baseline gap-2.5">
            <span className="font-serif text-2xl font-medium tracking-[0.08em] text-foreground">TEOS</span>
            <span className="font-mono text-[0.55rem] uppercase tracking-[0.2em] text-muted-foreground">
              BankChain
            </span>
          </Link>

          <nav className="hidden min-[1200px]:flex items-center gap-8">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="relative font-mono text-[0.7rem] uppercase tracking-[0.12em] text-muted-foreground transition-colors duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:text-foreground after:absolute after:-bottom-1 after:left-0 after:h-px after:w-0 after:bg-accent after:transition-all after:duration-300 hover:after:w-full"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <LanguageSwitcher compact />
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
              className="hidden min-h-10 border-accent/50 px-3 font-mono text-[0.65rem] uppercase tracking-[0.12em] text-accent hover:bg-accent hover:text-accent-foreground sm:inline-flex"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              Try Demo
            </Button>
            <Button
              asChild
              size="sm"
              className="hidden min-h-10 bg-primary px-4 font-mono text-[0.65rem] uppercase tracking-[0.12em] text-primary-foreground hover:bg-primary/90 sm:inline-flex"
            >
              <Link href={isAuthenticated ? "/client-dashboard" : "/login"}>
                <Wallet className="w-4 h-4" />
                {isAuthenticated ? "Dashboard" : "Login with Pi"}
              </Link>
            </Button>

            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-10 w-10 min-[1200px]:hidden"
                  aria-label="Open navigation"
                >
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-[min(22rem,90vw)] border-l border-border bg-background p-0">
                <SheetHeader className="border-b border-border px-6 py-5 text-left">
                  <SheetTitle className="flex items-baseline gap-2.5">
                    <span className="font-serif text-2xl font-medium tracking-[0.08em]">TEOS</span>
                    <span className="font-mono text-[0.55rem] uppercase tracking-[0.2em] text-muted-foreground">
                      BankChain
                    </span>
                  </SheetTitle>
                  <p className="eyebrow pt-1">Global financial system</p>
                </SheetHeader>
                <nav className="flex-1 overflow-y-auto px-3 py-4">
                  {NAV_LINKS.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center justify-between border-b border-border px-3 py-3.5 font-mono text-[0.7rem] uppercase tracking-[0.12em] text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {item.label}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  ))}
                </nav>
                <div className="space-y-2 border-t border-border p-4">
                  <LanguageSwitcher />
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full border-accent/50 text-accent hover:bg-accent hover:text-accent-foreground"
                    onClick={() => {
                      setMobileOpen(false)
                      handleTryDemo()
                    }}
                  >
                    <Play className="h-4 w-4 fill-current" />
                    Try Demo as @demo_user
                  </Button>
                  <Button asChild className="w-full bg-primary text-primary-foreground hover:bg-primary/90">
                    <Link
                      href={isAuthenticated ? "/client-dashboard" : "/login"}
                      onClick={() => setMobileOpen(false)}
                    >
                      <Wallet className="h-4 w-4" />
                      {isAuthenticated ? "Dashboard" : "Login with Pi"}
                    </Link>
                  </Button>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="section-band relative overflow-hidden border-b border-border">
          <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-12 lg:px-8 lg:py-24">
            <div className="space-y-8 lg:col-span-7">
              <p className="eyebrow flex items-center gap-2">
                <ShieldCheck className="h-3.5 w-3.5 text-accent" />
                Pi Core Team Compliant · Pi Auth Only
              </p>

              <h1 className="max-w-4xl font-serif text-[clamp(2.5rem,7vw,5rem)] font-medium leading-[0.98] tracking-[-0.03em] text-foreground">
                The Bank of the <em className="italic text-accent">Pi</em> Economy.
                <span className="mt-5 block max-w-3xl font-sans text-base font-normal leading-relaxed tracking-normal text-muted-foreground sm:text-lg">
                  {realUsers > 0 && realCountries > 0 ? (
                    <>
                      Trusted by{" "}
                      <span className="font-mono tabular-nums text-foreground">{realUsers}</span> Pioneers in{" "}
                      <span className="font-mono tabular-nums text-foreground">{realCountries}</span> Countries.
                    </>
                  ) : (
                    "Trusted by Pioneers Worldwide. Connect Pi Wallet to see live stats."
                  )}
                </span>
              </h1>

              <p className="max-w-[62ch] text-base leading-relaxed text-muted-foreground sm:text-lg">
                Trade Real-World Assets (Napa Valley, Upper Egypt Gold, Nile Solar, Dubai Marina), Swap Crypto,
                Trade Stocks, Stake with Smart Contracts, and vote in the TEOS DAO — secured by Pi Network SDK.
              </p>

              <div className="flex flex-col items-stretch gap-3 pt-2 sm:flex-row sm:items-center">
                <Button
                  asChild
                  size="lg"
                  className="h-12 min-h-12 bg-accent px-7 font-mono text-[0.7rem] uppercase tracking-[0.12em] text-accent-foreground hover:bg-accent/90"
                >
                  <Link href="/login">
                    <Wallet className="w-4 h-4" />
                    Launch App with Pi
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </Button>
                <Button
                  type="button"
                  size="lg"
                  variant="outline"
                  onClick={handleTryDemo}
                  className="h-12 min-h-12 border-accent/60 px-7 font-mono text-[0.7rem] uppercase tracking-[0.12em] text-accent hover:bg-accent hover:text-accent-foreground"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Try Demo as @demo_user
                </Button>
              </div>

              <form onSubmit={handleSearch} className="max-w-xl space-y-3 pt-2">
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search RWA, Shop, Exchange, Travel, Staking, Stocks, IPO..."
                      className="min-h-12 border-border bg-card pl-9 text-foreground placeholder:text-muted-foreground"
                    />
                  </div>
                  <Button
                    type="submit"
                    className="min-h-12 bg-primary px-5 font-mono text-[0.7rem] uppercase tracking-[0.12em] text-primary-foreground hover:bg-primary/90"
                  >
                    Go
                  </Button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_ROUTES.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="rounded-[2px] border border-border px-2.5 py-1 font-mono text-[0.6rem] uppercase tracking-[0.12em] text-muted-foreground transition-colors hover:border-accent hover:text-accent"
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              </form>
            </div>

            {/* Live market and telemetry */}
            <div className="space-y-5 lg:col-span-5">
              <div className="hairline-card overflow-hidden">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border p-5 sm:p-6">
                  <div className="space-y-2">
                    <p className="eyebrow">Live market</p>
                    <h2 className="font-serif text-2xl font-medium leading-tight text-foreground">
                      Live Pi Market &amp; Platform Telemetry
                    </h2>
                    <p className="font-mono text-[0.6rem] uppercase tracking-[0.12em] text-muted-foreground">
                      Dual Mode: {marketMode} · {market?.status || (marketLoading ? "LOADING" : "OFFLINE")}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {isCached && (
                      <Badge className="rounded-[2px] border-accent/40 bg-accent/10 text-[9px] font-normal text-foreground">
                        Cached 30s ago
                      </Badge>
                    )}
                    <Badge className="rounded-[2px] border-primary/40 bg-primary/10 text-[9px] font-normal text-foreground tabular-nums">
                      {onlineNow > 0 ? `${onlineNow} Online` : "Live Telemetry"}
                    </Badge>
                  </div>
                </div>

                <div className="space-y-5 p-5 sm:p-6">
                  <div className="space-y-2 border border-border bg-background/60 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="eyebrow">Live Pi Network Price</p>
                      {isCached && (
                        <span className="font-mono text-[0.55rem] uppercase tracking-[0.12em] text-accent">
                          Cached 30s ago
                        </span>
                      )}
                    </div>
                    {marketLoading && piUsd === null ? (
                      <div className="flex flex-wrap items-center justify-between gap-3 py-1">
                        <p className="text-sm font-medium text-foreground">Loading live Pi price...</p>
                        <Button
                          type="button"
                          size="sm"
                          onClick={retryMarket}
                          className="min-h-10 bg-primary font-mono text-[0.6rem] uppercase tracking-[0.12em] text-primary-foreground hover:bg-primary/90"
                        >
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          Retry
                        </Button>
                      </div>
                    ) : !isOffline && piUsd !== null ? (
                      <>
                        <p className="font-serif text-4xl font-medium tabular-nums text-foreground">
                          ${piUsd.toFixed(4)}{" "}
                          <span className="font-mono text-xs uppercase tracking-[0.12em] text-muted-foreground">
                            USD
                          </span>
                        </p>
                        <p className="text-xs text-muted-foreground">
                          24h Change:{" "}
                          {piChange !== null ? (
                            <span
                              className={
                                piChange >= 0
                                  ? "font-mono font-semibold text-primary"
                                  : "font-mono font-semibold text-destructive"
                              }
                            >
                              {piChange >= 0 ? "+" : ""}
                              {piChange.toFixed(2)}%
                            </span>
                          ) : (
                            "Unavailable"
                          )}
                        </p>
                        <p className="font-mono text-[0.55rem] uppercase leading-relaxed tracking-[0.12em] text-muted-foreground">
                          Source: {piSource} | Updated: {lastUpdatedTime || "--:--:--"} | Mode: {marketMode}
                        </p>
                      </>
                    ) : (
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="text-lg font-medium text-destructive">Unavailable</p>
                          <p className="font-mono text-[0.55rem] uppercase tracking-[0.12em] text-muted-foreground">
                            Source: Offline
                          </p>
                        </div>
                        <Button
                          type="button"
                          onClick={retryMarket}
                          className="min-h-10 bg-primary font-mono text-[0.6rem] uppercase tracking-[0.12em] text-primary-foreground hover:bg-primary/90"
                        >
                          <RefreshCw className="w-4 h-4" />
                          Retry
                        </Button>
                      </div>
                    )}
                  </div>

                  <p className="border-t border-border pt-4 text-[11px] leading-relaxed text-muted-foreground">
                    TEOS is not a bank. Pi is not fiat. Connect Pi Wallet for real funds or launch Demo Mode (not real money).
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 border border-border bg-card/40">
                <div className="border-b border-r border-border p-4">
                  <p className="eyebrow">Settled Pi TVL (DB)</p>
                  {realTvl > 0 ? (
                    <p className="mt-2 font-serif text-2xl font-medium tabular-nums text-foreground">
                      {realTvl.toLocaleString()} π
                    </p>
                  ) : (
                    <Link
                      href="/login"
                      className="mt-2 block text-xs font-medium text-foreground underline decoration-accent underline-offset-4 hover:text-accent"
                    >
                      No data yet - Connect Pi Wallet
                    </Link>
                  )}
                </div>

                <div className="border-b border-border p-4">
                  <p className="eyebrow">Countries Active</p>
                  {realCountries > 0 ? (
                    <p className="mt-2 font-serif text-2xl font-medium tabular-nums text-foreground">
                      {realCountries}
                    </p>
                  ) : (
                    <Link
                      href="/login"
                      className="mt-2 block text-xs font-medium text-foreground underline decoration-accent underline-offset-4 hover:text-accent"
                    >
                      No data yet - Connect Pi Wallet
                    </Link>
                  )}
                </div>

                <div className="border-r border-border p-4">
                  <p className="eyebrow">Verified Pioneers</p>
                  {realUsers > 0 ? (
                    <p className="mt-2 font-serif text-2xl font-medium tabular-nums text-foreground">
                      {realUsers}
                    </p>
                  ) : (
                    <Link
                      href="/login"
                      className="mt-2 block text-xs font-medium text-foreground underline decoration-accent underline-offset-4 hover:text-accent"
                    >
                      No data yet - Connect Pi Wallet
                    </Link>
                  )}
                </div>

                <div className="p-4">
                  <p className="eyebrow">Gold Price (PAXG)</p>
                  {paxgGramUsd !== null ? (
                    <>
                      <p className="mt-2 font-serif text-2xl font-medium tabular-nums text-foreground">
                        ${paxgGramUsd.toFixed(2)}/g
                      </p>
                      <p className="mt-1 truncate font-mono text-[0.5rem] uppercase tracking-[0.12em] text-muted-foreground">
                        Source: {paxgSource} | {lastUpdatedTime || "--:--:--"} | {marketMode}
                      </p>
                    </>
                  ) : marketLoading ? (
                    <p className="mt-2 text-xs text-muted-foreground">Loading...</p>
                  ) : (
                    <div className="mt-2 space-y-1">
                      <button
                        type="button"
                        onClick={retryMarket}
                        className="block text-left text-xs font-medium text-foreground underline decoration-destructive underline-offset-4"
                      >
                        Unavailable - [Retry]
                      </button>
                      <p className="font-mono text-[0.5rem] uppercase tracking-[0.12em] text-muted-foreground">
                        Source: Offline
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="border-b border-border">
          <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            <FinancialDisclaimer />
          </div>
        </section>

        {/* Live Feed + Pi Converter */}
        <section className="section-band border-b border-border">
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <LiveActivityFeed />
              </div>
              <div className="lg:col-span-7">
                <PiConverterWidget />
              </div>
            </div>
          </div>
        </section>

        {/* Featured Real-World Assets */}
        <section className="border-b border-border bg-card/30">
          <div className="mx-auto max-w-7xl space-y-8 px-4 py-16 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div className="space-y-3">
                <p className="eyebrow">Real-world assets</p>
                <h2 className="font-serif text-3xl font-medium leading-tight text-foreground sm:text-4xl">
                  Verified Real-World Assets (1 Token = 1 π)
                </h2>
                <p className="max-w-[62ch] text-sm leading-relaxed text-muted-foreground">
                  Fractional ownership across USA vineyards, Upper Egypt certified gold, Nile Delta clean solar &amp;
                  Dubai Marina real estate
                </p>
              </div>
              <Button asChild className="min-h-10 bg-primary font-mono text-[0.65rem] uppercase tracking-[0.12em] text-primary-foreground hover:bg-primary/90">
                <Link href="/rwa">
                  Explore RWA Marketplace <ArrowRight className="w-4 h-4" />
                </Link>
              </Button>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {state.rwaAssets.slice(0, 4).map((asset, index) => {
                const pct = Math.round((asset.soldTokens / asset.totalTokens) * 100)
                const cardNumber = String(index + 1).padStart(2, "0")
                return (
                  <Link key={asset.id} href="/rwa" className="group block h-full">
                    <article className="hairline-card flex h-full flex-col overflow-hidden">
                      <div className="relative h-44 w-full overflow-hidden bg-muted">
                        <img
                          src={asset.imageUrl || asset.fallbackUrl}
                          alt={asset.title}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                        <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2">
                          <span className="font-mono text-[0.6rem] uppercase tracking-[0.12em] text-white/75">
                            {cardNumber} / {asset.category}
                          </span>
                          <span className="rounded-[2px] border border-white/20 bg-background/85 px-2 py-1 font-mono text-[0.55rem] uppercase tracking-[0.12em] text-foreground tabular-nums">
                            {asset.annualYieldPct}% APY
                          </span>
                        </div>
                      </div>
                      <div className="flex flex-1 flex-col gap-3 border-t border-border p-4">
                        <div className="space-y-1.5">
                          <h3 className="line-clamp-1 font-serif text-xl font-medium leading-snug text-foreground">
                            {asset.title}
                          </h3>
                          <p className="font-mono text-[0.6rem] uppercase tracking-[0.12em] text-muted-foreground">
                            {asset.location}
                          </p>
                        </div>
                        <div className="mt-auto flex items-center justify-between border-t border-border pt-3 text-xs tabular-nums text-muted-foreground">
                          <span>{pct}% funded</span>
                          <span className="font-medium text-foreground underline decoration-accent underline-offset-4 group-hover:text-accent">
                            Buy 1 π →
                          </span>
                        </div>
                      </div>
                    </article>
                  </Link>
                )
              })}
            </div>
          </div>
        </section>

        {/* Super App Modules Directory */}
        <section className="section-band border-b border-border">
          <div className="mx-auto max-w-7xl space-y-8 px-4 py-16 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div className="space-y-3">
                <p className="eyebrow">Super app modules</p>
                <h2 className="font-serif text-3xl font-medium leading-tight text-foreground sm:text-4xl">
                  Explore TEOS V11.3.1 Super App Modules
                </h2>
                <p className="max-w-[62ch] text-sm leading-relaxed text-muted-foreground">
                  40+ banking, investing, shopping, AI banker, and Web3 modules powered by Pi Network
                </p>
              </div>
              <Button asChild variant="outline" className="min-h-10 border-accent/50 font-mono text-[0.65rem] uppercase tracking-[0.12em] text-accent hover:bg-accent hover:text-accent-foreground">
                <Link href="/leaderboard">View Pioneer Leaderboard</Link>
              </Button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
              ].map((card, index) => (
                <Link key={card.href} href={card.href} className="group block h-full">
                  <article className="hairline-card flex h-full flex-col gap-4 p-5">
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-mono text-[0.55rem] uppercase tracking-[0.12em] text-muted-foreground">
                        {String(index + 1).padStart(2, "0")} / Module
                      </span>
                      <card.icon className="h-5 w-5 text-accent" />
                    </div>
                    <div className="space-y-2">
                      <h3 className="font-serif text-xl font-medium leading-snug text-foreground">{card.title}</h3>
                      <p className="text-xs leading-relaxed text-muted-foreground">{card.sub}</p>
                    </div>
                    <ArrowRight className="mt-auto h-4 w-4 text-muted-foreground transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-0.5 group-hover:text-accent" />
                  </article>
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
