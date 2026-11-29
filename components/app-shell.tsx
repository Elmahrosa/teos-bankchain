"use client"

import type React from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import {
  Building2,
  Home,
  Wallet,
  ArrowLeftRight,
  ArrowDownLeft,
  ArrowUpRight,
  Crown,
  ShieldAlert,
  Landmark,
  Users,
  FileSearch,
  Activity,
  Scale,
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
} from "lucide-react"
import { useAuth } from "@/contexts/auth-context"
import { Header } from "@/components/header"
import { BottomNav } from "@/components/bottom-nav"
import { SiteFooter } from "@/components/site-footer"
import { Button } from "@/components/ui/button"
import { useBankingStore } from "@/lib/banking-store"

export function AppShell({
  children,
  founderMode = false,
}: {
  children: React.ReactNode
  founderMode?: boolean
}) {
  const { user, logout, hasPermission } = useAuth()
  const bankingState = useBankingStore()
  const pathname = usePathname()
  const router = useRouter()

  const isExecutiveRoute = pathname?.startsWith("/founder-dashboard")
  const effectiveFounder = founderMode || isExecutiveRoute || user?.role === "founder"
  const isStaff =
    effectiveFounder ||
    user?.role === "bank_admin" ||
    user?.role === "compliance_officer" ||
    user?.role === "operations"
  const isAgent = user?.role === "agent"

  const navGroups = [
    {
      heading: "Banking & Payments",
      items: [
        {
          label: effectiveFounder ? "Founder Command" : isStaff ? "Compliance Hub" : "Overview",
          href: effectiveFounder ? "/founder-dashboard" : isStaff ? "/dashboard" : "/client-dashboard",
          icon: effectiveFounder ? Crown : Home,
          show: true,
        },
        { label: "Wallets & FX", href: "/wallets", icon: Wallet, show: true },
        { label: "Global Remittance", href: "/remittance", icon: Send, show: true },
        { label: "Business Suite", href: "/business", icon: Store, show: true },
        { label: "Transactions", href: "/transactions", icon: ArrowLeftRight, show: true },
        { label: "Deposit", href: "/deposit", icon: ArrowDownLeft, show: true },
        { label: "Withdraw", href: "/withdraw", icon: ArrowUpRight, show: true },
      ],
    },
    {
      heading: "Security & Ecosystem",
      items: [
        { label: "TEOS Shield", href: "/security", icon: ShieldCheck, show: true },
        { label: "Proof of Reserves", href: "/proof-of-reserves", icon: FileCheck2, show: true },
        { label: "Pi Academy", href: "/learn", icon: GraduationCap, show: true },
        { label: "RWA Marketplace", href: "/rwa", icon: Sprout, show: true },
        { label: "Social Impact", href: "/impact", icon: HeartHandshake, show: true },
        { label: "Developer Portal", href: "/developers", icon: Code2, show: true },
      ],
    },
    {
      heading: "Governance & Rails",
      items: [
        { label: "Executive Suite", href: "/founder-dashboard", icon: Crown, show: isStaff },
        { label: "Compliance Hub", href: "/dashboard", icon: ShieldAlert, show: isStaff },
        { label: "Approvals & Admin", href: "/admin", icon: ShieldAlert, show: effectiveFounder || hasPermission("manage_users") },
        { label: "Settlement Rails", href: "/settlement", icon: Landmark, show: effectiveFounder || hasPermission("configure_settlement") },
        { label: "Agent Network", href: "/agents", icon: Users, show: isStaff || isAgent },
        { label: "Audit Logs", href: "/audit", icon: FileSearch, show: effectiveFounder || hasPermission("view_audit_logs") },
        { label: "API Monitor", href: "/monitoring", icon: Activity, show: isStaff },
      ],
    },
    {
      heading: "Account",
      items: [
        { label: "Legal & Terms", href: "/terms-dashboard", icon: Scale, show: true },
        { label: "Settings", href: "/settings", icon: Settings, show: true },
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

  return (
    <div className="min-h-screen bg-background flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-sidebar border-r border-sidebar-border z-40">
        <div className="h-14 px-5 border-b border-sidebar-border flex items-center gap-2.5 shrink-0">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <Building2 className="h-4 w-4 text-primary-foreground" />
            </span>
            <span className="font-bold text-base tracking-tight text-sidebar-foreground whitespace-nowrap">
              TEOS BankChain
            </span>
          </Link>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {navGroups.map((group) => {
            const visible = group.items.filter((i) => i.show)
            if (visible.length === 0) return null
            return (
              <div key={group.heading} className="space-y-1">
                <p className="px-3 text-xs font-semibold text-muted-foreground">{group.heading}</p>
                {visible.map((item) => {
                  const active = pathname === item.href
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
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
          <div className="p-4 border-t border-sidebar-border space-y-3 shrink-0">
            <div className="min-w-0 space-y-0.5">
              <p className="text-sm font-semibold text-sidebar-foreground truncate">
                {user?.piUsername ? `@${user.piUsername}` : effectiveFounder ? "Founder Pi Session" : "Pi Pioneer"}
              </p>
              {user?.piWalletAddress && (
                <p className="text-[11px] font-mono text-muted-foreground truncate" title={user.piWalletAddress}>
                  {user.piWalletAddress.length > 18
                    ? `${user.piWalletAddress.slice(0, 8)}…${user.piWalletAddress.slice(-6)}`
                    : user.piWalletAddress}
                </p>
              )}
              <p className="text-xs text-muted-foreground capitalize truncate">
                {effectiveFounder ? "Founder · Pi 2FA Verified" : `${user?.role.replace("_", " ")} · Pi Network`}
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="w-full justify-start bg-transparent"
              onClick={handleLogout}
            >
              <LogOut className="h-4 w-4 mr-2" />
              Disconnect Pi
            </Button>
          </div>
        )}
      </aside>

      {/* Main Content Frame */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64 pb-20 lg:pb-0">
        <Header founderMode={effectiveFounder} />
        {(bankingState.platformControls?.maintenanceMode ||
          bankingState.platformControls?.paymentsPaused ||
          bankingState.shieldSecurity?.emergencyFrozenUntil) && (
          <div className="bg-destructive/15 border-b border-destructive/30 px-4 py-2 text-xs text-destructive flex items-center justify-center gap-2 text-center font-medium">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              {bankingState.shieldSecurity?.emergencyFrozenUntil
                ? "TEOS Shield Emergency Lockdown is active — cards, vaults, and transfers are frozen for 24h."
                : bankingState.platformControls.maintenanceMode
                  ? `Maintenance Mode Active: ${bankingState.platformControls.pauseReason || "Scheduled core upgrade."}`
                  : `Outbound Payments Paused: ${bankingState.platformControls.pauseReason || "Compliance review."}`}
            </span>
          </div>
        )}
        {bankingState.platformControls?.announcements?.[0] && (
          <div className="bg-[#593B8B]/10 border-b border-[#593B8B]/20 px-4 py-1.5 text-xs text-foreground flex items-center justify-center gap-2 text-center">
            <Megaphone className="h-3.5 w-3.5 text-[#593B8B] dark:text-[#b794f4] shrink-0" />
            <span className="truncate max-w-4xl">{bankingState.platformControls.announcements[0].message}</span>
          </div>
        )}
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">{children}</main>
        <SiteFooter compact />
        <BottomNav founderMode={effectiveFounder} />
      </div>
    </div>
  )
}
