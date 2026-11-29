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
} from "lucide-react"
import { useAuth } from "@/contexts/auth-context"
import { Header } from "@/components/header"
import { BottomNav } from "@/components/bottom-nav"
import { Button } from "@/components/ui/button"

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, logout, hasPermission } = useAuth()
  const pathname = usePathname()
  const router = useRouter()

  const isStaff =
    user?.role === "founder" ||
    user?.role === "bank_admin" ||
    user?.role === "compliance_officer" ||
    user?.role === "operations"

  const navGroups = [
    {
      heading: "Banking",
      items: [
        {
          label: isStaff ? "Compliance Hub" : "Overview",
          href: isStaff ? "/dashboard" : "/client-dashboard",
          icon: Home,
          show: true,
        },
        { label: "Wallets & FX", href: "/wallets", icon: Wallet, show: true },
        { label: "Transactions", href: "/transactions", icon: ArrowLeftRight, show: true },
        { label: "Deposit", href: "/deposit", icon: ArrowDownLeft, show: true },
        { label: "Withdraw", href: "/withdraw", icon: ArrowUpRight, show: true },
      ],
    },
    {
      heading: "Governance & Rails",
      items: [
        { label: "Executive", href: "/founder-dashboard", icon: Crown, show: isStaff },
        { label: "Approvals & Admin", href: "/admin", icon: ShieldAlert, show: hasPermission("manage_users") },
        { label: "Settlement Rails", href: "/settlement", icon: Landmark, show: hasPermission("configure_settlement") },
        { label: "Agent Network", href: "/agents", icon: Users, show: user?.role !== "individual" },
        { label: "Audit Logs", href: "/audit", icon: FileSearch, show: hasPermission("view_audit_logs") },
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
    await logout()
    router.push("/login")
  }

  return (
    <div className="min-h-screen bg-background flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-sidebar border-r border-sidebar-border z-40">
        <div className="h-14 px-5 border-b border-sidebar-border flex items-center gap-2.5 shrink-0">
          <span className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
            <Building2 className="h-4 w-4 text-primary-foreground" />
          </span>
          <span className="font-bold text-base tracking-tight text-sidebar-foreground whitespace-nowrap">
            TEOS BankChain
          </span>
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

        {user && (
          <div className="p-4 border-t border-sidebar-border space-y-3 shrink-0">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-sidebar-foreground truncate">{user.name}</p>
              <p className="text-xs text-muted-foreground capitalize truncate">
                {user.role.replace("_", " ")} · MENA Tier {user.approvalTier ?? 0}
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="w-full justify-start bg-transparent"
              onClick={handleLogout}
            >
              <LogOut className="h-4 w-4 mr-2" />
              Sign Out
            </Button>
          </div>
        )}
      </aside>

      {/* Main Content Frame */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64 pb-16 lg:pb-0">
        <Header />
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">{children}</main>
        <BottomNav />
      </div>
    </div>
  )
}
