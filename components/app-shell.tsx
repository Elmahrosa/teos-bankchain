"use client"

import type React from "react"
import { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import {
  Building2,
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
  LogOut,
  GraduationCap,
  Sprout,
  HeartHandshake,
  Code2,
  Send,
  ShieldCheck,
  FileCheck2,
  Store,
  AlertTriangle,
  Megaphone,
  Coins,
  ShoppingBag,
  Plane,
  CreditCard,
  Receipt,
  Umbrella,
  Calendar,
  HelpCircle,
  Trophy,
  Sparkles,
  MapPin,
  Gamepad2,
  TrendingUp,
  HomeIcon,
  Vote,
  Rocket,
  Bot,
  Box,
  Gift,
  FileBarChart,
} from "lucide-react"
import { useAuth } from "@/contexts/auth-context"
import { Header } from "@/components/header"
import { BottomNav } from "@/components/bottom-nav"
import { SiteFooter } from "@/components/site-footer"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { ConfettiCelebration } from "@/components/confetti-celebration"
import { bankingStore, useBankingStore } from "@/lib/banking-store"
import { useToast } from "@/hooks/use-toast"

const ONBOARDING_STEPS = [
  { title: "Welcome to TEOS V11.3.1 BankChain", desc: "Your complete Pi Network Global Financial System with 40+ modules and Demo Mode." },
  { title: "Explore Global Dashboard & AI Banker", desc: "Track net worth across Pi/USD/IDR, view your Chart.js asset pie chart, and chat or speak with TEOS AI." },
  { title: "Invest in Foreign RWA & Stocks", desc: "Own fractional Napa Valley Vineyards, Upper Egypt Gold, Nile Solar, Dubai Marina & Apple/NVIDIA stocks." },
  { title: "Spend Everywhere with Pi", desc: "Pay in TEOS Shop, book Flights on TEOS Travel, or tap your Dark Blue + Gold TEOS VISA Card." },
  { title: "Vote & Earn in TEOS DAO & IPO", desc: "Claim TEOS Coins, stake up to 22% APY, earn daily Pi rewards, and govern future upgrades!" },
]

export function AppShell({
  children,
  founderMode = false,
}: {
  children: React.ReactNode
  founderMode?: boolean
}) {
  const { user, isDemoMode, exitDemoMode, logout, hasPermission } = useAuth()
  const bankingState = useBankingStore()
  const pathname = usePathname()
  const router = useRouter()
  const { toast } = useToast()

  const [tourOpen, setTourOpen] = useState(false)
  const [tourStep, setTourStep] = useState(0)
  const [dailyRewardPopup, setDailyRewardPopup] = useState(false)
  const [showConfetti, setShowConfetti] = useState(false)
  const [isOffline, setIsOffline] = useState(false)

  useEffect(() => {
    if (typeof window === "undefined") return
    setIsOffline(!navigator.onLine)
    const onOff = () => setIsOffline(true)
    const onOn = () => setIsOffline(false)
    window.addEventListener("offline", onOff)
    window.addEventListener("online", onOn)
    return () => {
      window.removeEventListener("offline", onOff)
      window.removeEventListener("online", onOn)
    }
  }, [])

  // V6 Onboarding Tour + V9 Daily Reward check
  useEffect(() => {
    if (typeof window === "undefined") return
    const today = new Date().toISOString().slice(0, 10)
    if (!bankingState.v3?.preferencesV10?.onboardingCompleted && !sessionStorage.getItem("teos_tour_seen")) {
      const t = setTimeout(() => {
        setTourOpen(true)
        sessionStorage.setItem("teos_tour_seen", "1")
      }, 900)
      return () => clearTimeout(t)
    }
    if (bankingState.v3?.preferencesV10?.lastDailyRewardDate !== today && !sessionStorage.getItem("teos_daily_shown")) {
      const t = setTimeout(() => {
        setDailyRewardPopup(true)
        sessionStorage.setItem("teos_daily_shown", "1")
      }, 1400)
      return () => clearTimeout(t)
    }
  }, [bankingState.v3?.preferencesV10?.onboardingCompleted, bankingState.v3?.preferencesV10?.lastDailyRewardDate])

  // V6 Simulated Push Offer after 10s
  useEffect(() => {
    if (typeof window === "undefined" || sessionStorage.getItem("teos_push_10s")) return
    const t = setTimeout(() => {
      sessionStorage.setItem("teos_push_10s", "1")
      toast({
        title: "New RWA Gold Pool Open!",
        description: "Invest 1 Pi and earn +0.5 Pi instant Pioneer welcome bonus!",
      })
    }, 10000)
    return () => clearTimeout(t)
  }, [toast])

  const effectiveFounder = founderMode || pathname?.startsWith("/founder-dashboard") || user?.role === "founder"
  const isStaff =
    effectiveFounder ||
    user?.role === "bank_admin" ||
    user?.role === "compliance_officer" ||
    user?.role === "operations"

  const navGroups = [
    {
      heading: "Core Banking & Cards",
      items: [
        { label: effectiveFounder ? "Founder Command" : "Dashboard 2.0", href: effectiveFounder ? "/founder-dashboard" : "/client-dashboard", icon: effectiveFounder ? Crown : Home, show: true },
        { label: "Multi-Crypto Wallet", href: "/wallet", icon: Wallet, show: true },
        { label: "TEOS Exchange", href: "/exchange", icon: Coins, show: true },
        { label: "TEOS VISA Card", href: "/card", icon: CreditCard, show: true },
        { label: "Bill Pay", href: "/bills", icon: Receipt, show: true },
        { label: "Pi Loans", href: "/loans", icon: Landmark, show: true },
        { label: "Remittance", href: "/remittance", icon: Send, show: true },
        { label: "Transactions", href: "/transactions", icon: ArrowLeftRight, show: true },
      ],
    },
    {
      heading: "Global Investments",
      items: [
        { label: "Foreign RWA", href: "/rwa", icon: Sprout, show: true },
        { label: "Stock Market", href: "/stocks", icon: TrendingUp, show: true },
        { label: "Real Estate", href: "/real-estate", icon: HomeIcon, show: true },
        { label: "Gold Vault 2.0", href: "/vault", icon: ShieldCheck, show: true },
        { label: "Pi Staking", href: "/staking", icon: Coins, show: true },
        { label: "AI Trading Bots", href: "/ai-trading", icon: Bot, show: true },
        { label: "Copy Trading", href: "/copy-trading", icon: Users, show: true },
      ],
    },
    {
      heading: "Lifestyle & Commerce",
      items: [
        { label: "TEOS Shop", href: "/shop", icon: ShoppingBag, show: true },
        { label: "TEOS Travel", href: "/travel", icon: Plane, show: true },
        { label: "TEOS Business", href: "/business", icon: Store, show: true },
        { label: "TEOS Insurance", href: "/insurance", icon: Umbrella, show: true },
        { label: "TEOS Junior & Family", href: "/junior", icon: Users, show: true },
        { label: "Pi Academy", href: "/learn", icon: GraduationCap, show: true },
        { label: "Mini Games", href: "/game", icon: Gamepad2, show: true },
        { label: "NFT Badges", href: "/nft", icon: Sparkles, show: true },
      ],
    },
    {
      heading: "Global Financial V11.3.1",
      items: [
        { label: "TEOS IPO Coin", href: "/ipo", icon: Coins, show: true },
        { label: "TEOS DAO Governance", href: "/dao", icon: Vote, show: true },
        { label: "Pi Launchpad", href: "/launchpad", icon: Rocket, show: true },
        { label: "Central Bank CBDC", href: "/central-bank", icon: Landmark, show: true },
        { label: "Metaverse Branch", href: "/metaverse", icon: Box, show: true },
        { label: "Global Charity Bank", href: "/charity-bank", icon: HeartHandshake, show: true },
        { label: "OMNI PI Impact", href: "/impact", icon: HeartHandshake, show: true },
        { label: "TEOS PRO", href: "/pro", icon: Crown, show: true },
      ],
    },
    {
      heading: "Community, Security & Tools",
      items: [
        { label: "Community Social", href: "/community", icon: Users, show: true },
        { label: "Events & Summit", href: "/events", icon: Calendar, show: true },
        { label: "Pi ATM Map", href: "/atm-map", icon: MapPin, show: true },
        { label: "Leaderboard", href: "/leaderboard", icon: Trophy, show: true },
        { label: "Refer & Earn", href: "/referral", icon: Gift, show: true },
        { label: "Reports & Tax", href: "/reports", icon: FileBarChart, show: true },
        { label: "TEOS Shield", href: "/security", icon: ShieldCheck, show: true },
        { label: "Proof of Reserves", href: "/proof-of-reserves", icon: FileCheck2, show: true },
        { label: "Help & Support", href: "/help", icon: HelpCircle, show: true },
        { label: "Developers", href: "/developers", icon: Code2, show: true },
        { label: "Settings", href: "/settings", icon: Settings, show: true },
        { label: "Founder Command", href: "/founder-dashboard", icon: Crown, show: isStaff },
        { label: "Audit Logs", href: "/audit", icon: FileSearch, show: effectiveFounder || hasPermission("view_audit_logs") },
        { label: "API Monitor", href: "/monitoring", icon: Activity, show: isStaff },
      ],
    },
  ]

  const handleLogout = async () => {
    if (effectiveFounder) {
      await fetch("/api/auth/founder-logout", { method: "POST" }).catch(() => {})
    }
    await logout()
    router.push("/login")
  }

  const piWallet = bankingState.wallets.find((w) => w.currency === "PI")

  return (
    <div className="min-h-screen bg-background flex">
      <ConfettiCelebration active={showConfetti} />

      {/* Desktop Sidebar */}
      <aside className="app-sidebar hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-sidebar border-r border-sidebar-border z-40">
        <div className="h-14 px-5 border-b border-sidebar-border flex items-center justify-between gap-2 shrink-0">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg border border-accent/30 bg-accent/10 flex items-center justify-center">
              <Building2 className="h-4 w-4 text-accent" />
            </span>
            <span className="font-bold text-base tracking-tight text-sidebar-foreground whitespace-nowrap">
              TEOS V11.3.1
            </span>
          </Link>
          <Badge variant="outline" className="text-[10px] border-emerald-500/40 text-emerald-600">
            MAINNET
          </Badge>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {navGroups.map((group) => {
            const visible = group.items.filter((i) => i.show)
            if (visible.length === 0) return null
            return (
              <div key={group.heading} className="space-y-1">
                <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{group.heading}</p>
                {visible.map((item) => {
                  const active = pathname === item.href
                  return (
                    <Link
                      key={item.href + item.label}
                      href={item.href}
                      className={`flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                        active
                          ? "bg-primary text-primary-foreground"
                          : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                      }`}
                    >
                      <item.icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  )
                })}
              </div>
            )
          })}
        </nav>

        {(user || effectiveFounder) && (
          <div className="p-3 border-t border-sidebar-border space-y-2 shrink-0">
            <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-1.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300 text-center">
              TEOS V11.3.1 COMPLETE · READY FOR MAINNET
            </div>
            <div className="min-w-0 space-y-0.5 px-1">
              <p className="text-xs font-semibold text-sidebar-foreground truncate">
                {user?.piUsername ? `@${user.piUsername}` : "Founder Pi Session"}
              </p>
              <p className="text-[11px] text-muted-foreground truncate">
                {isDemoMode ? "Demo Sandbox Mode" : `${bankingState.v3?.metaverse?.selectedAvatar || "Pioneer"} · Lvl ${bankingState.v3?.preferencesV10?.level || 3}`}
              </p>
            </div>
            <Button variant="outline" size="sm" className="w-full justify-start bg-transparent h-9 text-xs" onClick={handleLogout}>
              <LogOut className="h-3.5 w-3.5 mr-2" />
              {isDemoMode ? "Exit Demo" : "Disconnect Pi"}
            </Button>
          </div>
        )}
      </aside>

      {/* Main Content Frame */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64 pb-20 lg:pb-0">
        <Header founderMode={effectiveFounder} />

        {/* Demo Sandbox Banner — Explicitly Labeled */}
        {isDemoMode && (
          <div className="bg-amber-400/95 text-[#0B1A3A] border-b border-amber-600/30 px-4 py-2 text-xs font-semibold flex flex-wrap items-center justify-center gap-3">
            <Badge className="bg-[#0B1A3A] text-amber-300 font-bold text-[10px]">DEMO - NOT REAL MONEY</Badge>
            <span>
              Simulated Sandbox Balance ({(piWallet?.availableBalance ?? 0).toLocaleString()} π) — Connect Real Pi Wallet in Pi Browser for live Mainnet funds.
            </span>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                className="h-8 px-2.5 text-[11px] bg-white text-[#0B1A3A] border-[#0B1A3A]"
                onClick={() => {
                  exitDemoMode()
                  router.push("/")
                }}
              >
                Exit Demo
              </Button>
              <Button
                size="sm"
                className="h-8 px-2.5 text-[11px] bg-primary text-primary-foreground"
                onClick={() => {
                  exitDemoMode()
                  router.push("/login")
                }}
              >
                Connect Real Pi Wallet
              </Button>
            </div>
          </div>
        )}

        {/* Offline Banner */}
        {isOffline && (
          <div className="bg-slate-800 text-amber-300 px-4 py-2 text-xs font-medium text-center">
            Offline Mode Active — Generate signed Offline QR codes on your Dashboard; transfers auto-sync when online.
          </div>
        )}

        {/* Emergency / Maintenance / Founder Kill Switch */}
        {(bankingState.platformControls?.maintenanceMode ||
          bankingState.platformControls?.paymentsPaused ||
          bankingState.v3?.preferencesV10?.globalKillSwitch ||
          bankingState.shieldSecurity?.emergencyFrozenUntil) && (
          <div className="bg-destructive/15 border-b border-destructive/30 px-4 py-2 text-xs text-destructive flex items-center justify-center gap-2 text-center font-medium">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              {bankingState.v3?.preferencesV10?.globalKillSwitch
                ? "Founder Global Kill Switch Active — All transactions paused pending Founder verification."
                : bankingState.shieldSecurity?.emergencyFrozenUntil
                  ? "TEOS Shield Emergency Lockdown active — cards, vaults & transfers frozen for 24h."
                  : bankingState.platformControls.maintenanceMode
                    ? `Maintenance Mode Active: ${bankingState.platformControls.pauseReason || "Scheduled core upgrade."}`
                    : `Outbound Payments Paused: ${bankingState.platformControls.pauseReason || "Compliance review."}`}
            </span>
          </div>
        )}

        {(bankingState.v3?.preferencesV10?.emergencyBroadcastBanner || bankingState.platformControls?.announcements?.[0]) && (
          <div className="bg-accent/10 border-b border-accent/20 px-4 py-1.5 text-xs text-foreground flex items-center justify-center gap-2 text-center">
            <Megaphone className="h-3.5 w-3.5 text-accent shrink-0" />
            <span className="truncate max-w-4xl">
              {bankingState.v3?.preferencesV10?.emergencyBroadcastBanner || bankingState.platformControls.announcements[0].message}
            </span>
          </div>
        )}

        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">{children}</main>
        <SiteFooter compact />
        <BottomNav founderMode={effectiveFounder} />
      </div>

      {/* 5-Step Onboarding Tour Dialog */}
      <Dialog open={tourOpen} onOpenChange={setTourOpen}>
        <DialogContent>
          <DialogHeader>
            <Badge className="w-fit bg-primary text-primary-foreground text-xs">Step {tourStep + 1} of 5</Badge>
            <DialogTitle className="pt-2">{ONBOARDING_STEPS[tourStep].title}</DialogTitle>
            <DialogDescription>{ONBOARDING_STEPS[tourStep].desc}</DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex flex-row justify-between gap-2">
            <Button
              variant="ghost"
              onClick={() => {
                bankingStore.updatePreferencesV10({ onboardingCompleted: true })
                setTourOpen(false)
              }}
            >
              Skip Tour
            </Button>
            <Button
              className="bg-primary text-primary-foreground"
              onClick={() => {
                if (tourStep < 4) {
                  setTourStep(tourStep + 1)
                } else {
                  bankingStore.updatePreferencesV10({ onboardingCompleted: true })
                  setTourOpen(false)
                }
              }}
            >
              {tourStep < 4 ? "Next Step" : "Start Banking with Pi"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* V9 Daily +1 Pi Reward Popup */}
      <Dialog open={dailyRewardPopup} onOpenChange={setDailyRewardPopup}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Gift className="w-5 h-5 text-amber-500" />
              Daily Pioneer Login Reward!
            </DialogTitle>
            <DialogDescription>
              Claim your daily +1 Pi &amp; +10 XP bonus for returning to TEOS V11.3.1 BankChain today.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              className="w-full min-h-12 bg-primary text-primary-foreground font-bold"
              onClick={() => {
                const claimed = bankingStore.claimDailyReward()
                setDailyRewardPopup(false)
                if (claimed > 0) {
                  setShowConfetti(true)
                  setTimeout(() => setShowConfetti(false), 3200)
                  toast({
                    title: "+1 Pi Daily Reward Claimed!",
                    description: "+1 Pi and +10 XP added to your Pioneer account.",
                  })
                }
              }}
            >
              Claim +1 Pi Now
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
