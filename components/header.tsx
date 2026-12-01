"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useTheme } from "next-themes"
import {
  Bell,
  Menu,
  Building2,
  Sun,
  Moon,
  LogOut,
  CheckCheck,
  Home,
  Wallet,
  ArrowLeftRight,
  Crown,
  ShieldAlert,
  Landmark,
  Users,
  FileSearch,
  Activity,
  Settings,
  GraduationCap,
  Sprout,
  HeartHandshake,
  Code2,
  Send,
  ShieldCheck,
  FileCheck2,
  Store,
  Monitor,
  Search,
  Volume2,
  VolumeX,
  ShoppingBag,
  Plane,
  TrendingUp,
  Coins,
  CreditCard,
  Bot,
  Play,
  Sparkles,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useAuth } from "@/contexts/auth-context"
import { NotificationService, type Notification } from "@/lib/notifications"
import { bankingStore, useBankingStore } from "@/lib/banking-store"
import { useLiveMarket } from "@/hooks/use-live-market"
import { useToast } from "@/hooks/use-toast"

export function Header({ founderMode = false }: { founderMode?: boolean }) {
  const { user, isAuthenticated, isDemoMode, enterDemoMode, logout, hasPermission } = useAuth()
  const state = useBankingStore()
  const { market, marketLoading, retryMarket } = useLiveMarket()
  const router = useRouter()
  const pathname = usePathname()
  const { toast } = useToast()
  const { theme, resolvedTheme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [searchQuery, setSearchQuery] = useState("")
  const [quickSwapPi, setQuickSwapPi] = useState("10")

  useEffect(() => {
    setMounted(true)
    setNotifications([...NotificationService.getNotifications()])
    return NotificationService.subscribe((list) => {
      setNotifications([...list])
    })
  }, [])

  const unreadCount = notifications.filter((n) => !n.read).length
  const effectiveFounder = founderMode || pathname?.startsWith("/founder-dashboard") || user?.role === "founder"
  const isStaff =
    effectiveFounder ||
    user?.role === "bank_admin" ||
    user?.role === "compliance_officer" ||
    user?.role === "operations"

  const prefs = state.v3?.preferencesV10
  const usdRate = market?.piUsd ?? null
  const piChange = market?.piChange24hPct
  const btcQuote = market?.crypto?.find((c) => c.symbol === "BTC")
  const ethQuote = market?.crypto?.find((c) => c.symbol === "ETH")
  const aaplQuote = market?.stocks?.find((s) => s.symbol === "AAPL")
  const isPro = state.v3?.proMembership?.isPro

  const navItems = [
    {
      label: effectiveFounder ? "Founder Command" : isStaff ? "Compliance Hub" : "Overview",
      href: effectiveFounder ? "/founder-dashboard" : isStaff ? "/dashboard" : "/client-dashboard",
      icon: effectiveFounder ? Crown : Home,
      show: true,
    },
    { label: "Multi-Crypto Wallet", href: "/wallet", icon: Wallet, show: true },
    { label: "TEOS Exchange", href: "/exchange", icon: Coins, show: true },
    { label: "TEOS VISA Card", href: "/card", icon: CreditCard, show: true },
    { label: "RWA Marketplace", href: "/rwa", icon: Sprout, show: true },
    { label: "Stocks & Gold", href: "/stocks", icon: TrendingUp, show: true },
    { label: "TEOS Shop", href: "/shop", icon: ShoppingBag, show: true },
    { label: "TEOS Travel", href: "/travel", icon: Plane, show: true },
    { label: "Staking", href: "/staking", icon: Coins, show: true },
    { label: "Global Remittance", href: "/remittance", icon: Send, show: true },
    { label: "Business Suite", href: "/business", icon: Store, show: true },
    { label: "AI Trading Bots", href: "/ai-trading", icon: Bot, show: true },
    { label: "TEOS IPO & DAO", href: "/ipo", icon: Landmark, show: true },
    { label: "TEOS Shield", href: "/security", icon: ShieldCheck, show: true },
    { label: "Proof of Reserves", href: "/proof-of-reserves", icon: FileCheck2, show: true },
    { label: "Pi Academy", href: "/learn", icon: GraduationCap, show: true },
    { label: "Social Impact", href: "/impact", icon: HeartHandshake, show: true },
    { label: "Developer Portal", href: "/developers", icon: Code2, show: true },
    { label: "Approvals & Admin", href: "/admin", icon: ShieldAlert, show: effectiveFounder || hasPermission("manage_users") },
    { label: "Audit Logs", href: "/audit", icon: FileSearch, show: effectiveFounder || hasPermission("view_audit_logs") },
    { label: "API Monitor", href: "/monitoring", icon: Activity, show: isStaff },
    { label: "Settings", href: "/settings", icon: Settings, show: true },
  ].filter((item) => item.show)

  const handleGlobalSearch = (e: React.FormEvent) => {
    e.preventDefault()
    const q = searchQuery.trim().toLowerCase()
    if (!q) return
    const map: Array<[string[], string]> = [
      [["rwa", "vineyard", "solar"], "/rwa"],
      [["shop", "iphone", "macbook", "merch"], "/shop"],
      [["travel", "flight", "hotel", "dubai"], "/travel"],
      [["exchange", "swap", "usdt", "btc"], "/exchange"],
      [["stak", "vault", "gold"], "/staking"],
      [["stock", "aapl", "tsla", "nvda"], "/stocks"],
      [["estate", "property", "paris"], "/real-estate"],
      [["card", "visa"], "/card"],
      [["loan", "pinjam", "borrow"], "/loans"],
      [["bill", "pulsa", "netflix", "electric"], "/bills"],
      [["insur", "claim"], "/insurance"],
      [["nft", "badge"], "/nft"],
      [["atm", "map"], "/atm-map"],
      [["junior", "kid", "family"], "/junior"],
      [["game", "spin", "tycoon"], "/game"],
      [["pro", "vip"], "/pro"],
      [["metaverse", "3d", "lobby"], "/metaverse"],
      [["bot", "ai trad"], "/ai-trading"],
      [["copy", "whale"], "/copy-trading"],
      [["ipo", "teos coin"], "/ipo"],
      [["central", "cbdc", "government"], "/central-bank"],
      [["dao", "vote", "proposal"], "/dao"],
      [["launch", "pisolar"], "/launchpad"],
      [["event", "summit"], "/events"],
      [["communit", "feed"], "/community"],
      [["help", "support", "faq"], "/help"],
      [["report", "tax", "statement"], "/reports"],
      [["charity", "omni", "gaza"], "/charity-bank"],
    ]
    const match = map.find(([keys]) => keys.some((k) => q.includes(k)))
    router.push(match ? match[1] : "/client-dashboard")
  }

  const handleQuickSwap = () => {
    const amt = Number.parseFloat(quickSwapPi) || 1
    try {
      const rec = bankingStore.executeExchangeSwap("PI", "USDT", amt)
      toast({
        title: isDemoMode ? "Demo Transaction Successful" : "Quick Swap Executed",
        description: `Swapped ${rec.fromAmount} Pi -> ${rec.toAmount} USDT`,
      })
    } catch (err: any) {
      toast({ title: "Swap Error", description: err.message, variant: "destructive" })
    }
  }

  const handleLogout = async () => {
    setDrawerOpen(false)
    if (effectiveFounder) {
      await fetch("/api/auth/founder-logout", { method: "POST" }).catch(() => {})
    }
    await logout()
    router.push("/login")
  }

  return (
    <div className="sticky top-0 z-30">
      {/* Real-Time 30s Live Market Ticker */}
      <div className="bg-[#0B1A3A] text-white text-[11px] px-4 py-1 flex items-center justify-between gap-4 overflow-x-auto whitespace-nowrap border-b border-white/10">
        <div className="flex items-center gap-4 tabular-nums">
          <span className="font-semibold text-amber-400 inline-flex items-center gap-1.5">
            Pi:{" "}
            {usdRate !== null ? (
              `$${usdRate.toFixed(4)} USD`
            ) : marketLoading ? (
              "Loading..."
            ) : (
              <>
                <span>Unavailable -</span>
                <button
                  type="button"
                  onClick={retryMarket}
                  className="underline text-white hover:text-amber-300 font-semibold"
                >
                  [Retry]
                </button>
              </>
            )}{" "}
            {piChange !== null && piChange !== undefined && (
              <span className={piChange >= 0 ? "text-emerald-400" : "text-rose-400"}>
                {piChange >= 0 ? "▲" : "▼"} {Math.abs(piChange).toFixed(2)}%
              </span>
            )}
          </span>
          <span>
            Gold:{" "}
            {market?.paxg?.pricePerGram !== null && market?.paxg?.pricePerGram !== undefined
              ? `$${market.paxg.pricePerGram.toFixed(2)}/g`
              : market?.goldUsdPerGram
                ? `$${market.goldUsdPerGram}/g`
                : marketLoading
                  ? "Loading..."
                  : "Unavailable"}
          </span>
          <span>
            BTC: {btcQuote?.usdPrice ? `$${btcQuote.usdPrice.toLocaleString()}` : "Offline"}
          </span>
          <span className="hidden sm:inline">
            ETH: {ethQuote?.usdPrice ? `$${ethQuote.usdPrice.toLocaleString()}` : "Offline"}
          </span>
          <span className="hidden md:inline">
            AAPL: {aaplQuote?.usdPrice ? `$${aaplQuote.usdPrice.toFixed(2)}` : "Unavailable"}
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {isDemoMode && (
            <Badge className="bg-amber-400 text-[#0B1A3A] font-extrabold text-[10px] py-0">
              DEMO - NOT REAL MONEY
            </Badge>
          )}
          {market?.status === "CACHED" && (
            <Badge className="bg-amber-500/25 text-amber-200 border-amber-400/40 text-[10px] py-0">
              Cached 30s ago
            </Badge>
          )}
          <span className="hidden md:inline text-[10px] text-slate-300">
            {usdRate === null && !marketLoading
              ? "Source: Offline"
              : `Source: ${market?.pi?.source || market?.piSource || "Offline"} | Updated: ${
                  market?.updatedAt
                    ? new Date(market.updatedAt).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                        second: "2-digit",
                        hour12: false,
                      })
                    : "--:--:--"
                } | Mode: ${market?.mode || (usdRate !== null ? "Server" : "Offline")}`}
          </span>
        </div>
      </div>

      <header className="h-14 bg-card/95 backdrop-blur border-b border-border px-3 lg:px-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="h-9 w-9 lg:hidden shrink-0" aria-label="Open navigation">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 p-0 flex flex-col">
              <SheetHeader className="px-5 py-4 border-b border-border text-left">
                <SheetTitle className="flex items-center gap-2.5 text-base font-bold">
                  <span className="w-8 h-8 rounded-lg bg-[#0B1A3A] flex items-center justify-center">
                    <Building2 className="h-4 w-4 text-amber-400" />
                  </span>
                  TEOS BankChain V11.3.1
                </SheetTitle>
              </SheetHeader>
              <nav className="flex-1 overflow-y-auto p-3 space-y-1">
                {navItems.map((item) => {
                  const active = pathname === item.href
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setDrawerOpen(false)}
                      className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                        active
                          ? "bg-[#593B8B] text-white"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground"
                      }`}
                    >
                      <item.icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  )
                })}
              </nav>
              {(user || effectiveFounder) && (
                <div className="p-4 border-t border-border space-y-3">
                  <div className="text-xs space-y-0.5">
                    <p className="font-semibold text-foreground truncate">
                      {user?.piUsername ? `@${user.piUsername}` : effectiveFounder ? "Founder Pi Session" : "Pi Pioneer"}
                    </p>
                    <p className="text-muted-foreground capitalize">
                      {isDemoMode ? "Demo Sandbox Account" : effectiveFounder ? "Founder · Pi 2FA Verified" : "Pi Network Auth"}
                    </p>
                  </div>
                  <Button variant="outline" size="sm" className="w-full justify-start" onClick={handleLogout}>
                    <LogOut className="h-4 w-4 mr-2" />
                    {isDemoMode ? "Exit Demo Mode" : "Disconnect Pi"}
                  </Button>
                </div>
              )}
            </SheetContent>
          </Sheet>

          <Link
            href={effectiveFounder ? "/founder-dashboard" : isStaff ? "/dashboard" : "/client-dashboard"}
            className="flex items-center gap-2 whitespace-nowrap shrink-0 lg:hidden"
          >
            <span className="w-7 h-7 rounded-lg bg-[#0B1A3A] flex items-center justify-center">
              <Building2 className="h-4 w-4 text-amber-400" />
            </span>
            <span className="text-sm font-bold tracking-tight text-foreground">TEOS</span>
          </Link>

          {/* Global Search Input + Cmd+K Trigger */}
          <form onSubmit={handleGlobalSearch} className="hidden md:flex items-center relative w-56 xl:w-72">
            <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 pointer-events-none" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search RWA, Shop, Stocks, IPO..."
              className="h-9 pl-8 pr-12 text-xs bg-muted/50"
            />
            <button
              type="button"
              onClick={() => window.dispatchEvent(new Event("teos-open-command-palette"))}
              className="absolute right-1.5 px-1.5 py-0.5 rounded border border-border bg-background text-[10px] font-mono text-muted-foreground hover:text-foreground"
              title="Open Quick Command (Ctrl+K)"
            >
              ⌘K
            </button>
          </form>

          {/* Quick Swap Widget */}
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className="hidden xl:inline-flex h-9 text-xs gap-1.5">
                <ArrowLeftRight className="w-3.5 h-3.5 text-[#593B8B]" />
                Quick Swap
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-72 p-3 space-y-2.5">
              <p className="text-xs font-semibold">Instant Pi → USDT Swap (0.1% Fee)</p>
              <div className="flex items-center gap-2">
                <Input
                  type="number"
                  min="1"
                  value={quickSwapPi}
                  onChange={(e) => setQuickSwapPi(e.target.value)}
                  className="h-9 text-xs font-bold"
                />
                <span className="text-xs font-semibold">Pi</span>
                <span className="text-xs text-muted-foreground">
                  = {usdRate !== null ? ((Number.parseFloat(quickSwapPi) || 0) * usdRate * 0.999).toFixed(2) : "0.00"} USDT
                </span>
              </div>
              <Button size="sm" className="w-full h-9 bg-[#593B8B] text-white" onClick={handleQuickSwap}>
                Swap Now
              </Button>
            </PopoverContent>
          </Popover>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {effectiveFounder && (
            <Badge className="hidden sm:inline-flex bg-amber-400 text-[#0B1A3A] font-extrabold text-[11px] gap-1">
              <Crown className="w-3 h-3" />
              FOUNDER - TEOS
            </Badge>
          )}

          {isAuthenticated && user && (
            <div className="hidden lg:flex items-center gap-2 rounded-lg border bg-muted/40 px-2.5 py-1 text-xs">
              <span className="font-semibold text-foreground flex items-center gap-1">
                @{user.piUsername}
                {isPro && (
                  <span title="TEOS PRO Member" className="inline-flex">
                    <Crown className="w-3.5 h-3.5 text-amber-500" />
                  </span>
                )}
              </span>
              <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                {isDemoMode ? "DEMO" : `Lvl ${prefs?.level || 1}`}
              </Badge>
            </div>
          )}

          {!isAuthenticated && (
            <>
              <Button
                size="sm"
                variant="outline"
                className="min-h-10 text-xs font-semibold border-[#0B1A3A]"
                onClick={() => {
                  enterDemoMode()
                  router.push("/client-dashboard")
                }}
              >
                <Play className="w-3 h-3 mr-1 fill-current" />
                Try Demo as @demo_user
              </Button>
              <Button asChild size="sm" className="min-h-10 text-xs bg-[#593B8B] text-white">
                <Link href="/login">Login with Pi</Link>
              </Button>
            </>
          )}

          {/* Language Switcher EN / ID / AR / FR */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="h-9 px-2 text-xs font-semibold uppercase">
                {prefs?.language || "EN"}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {(["en", "id", "ar", "fr"] as const).map((lng) => (
                <DropdownMenuItem key={lng} onClick={() => bankingStore.updatePreferencesV10({ language: lng })}>
                  {lng === "en" ? "English (EN)" : lng === "id" ? "Indonesia (ID)" : lng === "ar" ? "Arabic (AR)" : "Français (FR)"}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Currency Display Switcher Pi / USD / IDR */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="hidden sm:inline-flex h-9 px-2 text-xs font-semibold">
                {prefs?.displayCurrency || "PI"}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {(["PI", "USD", "IDR"] as const).map((cur) => (
                <DropdownMenuItem key={cur} onClick={() => bankingStore.updatePreferencesV10({ displayCurrency: cur })}>
                  Display in {cur}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Sound Effects Toggle */}
          <Button
            variant="ghost"
            size="icon"
            className="hidden sm:inline-flex h-9 w-9"
            onClick={() => bankingStore.updatePreferencesV10({ soundEnabled: !(prefs?.soundEnabled ?? true) })}
            aria-label="Toggle sound effects"
            title={prefs?.soundEnabled ? "Sound On" : "Sound Off"}
          >
            {prefs?.soundEnabled ? <Volume2 className="h-4 w-4 text-emerald-600" /> : <VolumeX className="h-4 w-4 text-muted-foreground" />}
          </Button>

          {/* Theme Mode */}
          {mounted && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-9 w-9" aria-label="Theme mode">
                  {theme === "system" ? (
                    <Monitor className="h-4 w-4" />
                  ) : resolvedTheme === "dark" ? (
                    <Moon className="h-4 w-4" />
                  ) : (
                    <Sun className="h-4 w-4" />
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => setTheme("light")}>Light Mode</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setTheme("dark")}>Dark Mode</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setTheme("system")}>Auto (System)</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}

          {/* Notification Bell (3) */}
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="ghost" size="icon" className="h-9 w-9 relative" aria-label="Notifications">
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 bg-destructive text-destructive-foreground text-[10px] font-semibold rounded-full flex items-center justify-center tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-80 p-0">
              <div className="flex items-center justify-between px-4 py-3 border-b border-border">
                <span className="text-sm font-semibold flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#593B8B]" />
                  Notifications ({unreadCount})
                </span>
                {unreadCount > 0 && (
                  <button
                    onClick={() => NotificationService.markAllAsRead()}
                    className="text-xs text-primary hover:underline flex items-center gap-1"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    Mark All Read
                  </button>
                )}
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-border">
                {notifications.length === 0 ? (
                  <p className="py-8 text-center text-xs text-muted-foreground">No recent notifications</p>
                ) : (
                  notifications.slice(0, 8).map((n) => (
                    <button
                      key={n.id}
                      onClick={() => {
                        NotificationService.markAsRead(n.id)
                        if (n.actionUrl) router.push(n.actionUrl)
                      }}
                      className={`w-full text-left px-4 py-3 hover:bg-muted/60 transition-colors ${
                        n.read ? "opacity-65" : "bg-primary/5"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-foreground">{n.title}</span>
                        <span className="text-[11px] text-muted-foreground tabular-nums">
                          {new Date(n.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{n.message}</p>
                    </button>
                  ))
                )}
              </div>
            </PopoverContent>
          </Popover>
        </div>
      </header>
    </div>
  )
}
