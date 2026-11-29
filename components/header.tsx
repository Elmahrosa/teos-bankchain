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
  ArrowDownLeft,
  ArrowUpRight,
  ShieldAlert,
  Crown,
  Users,
  Landmark,
  FileSearch,
  Activity,
  Settings,
  Scale,
  GraduationCap,
  Sprout,
  HeartHandshake,
  Code2,
  Send,
  ShieldCheck,
  FileCheck2,
  Store,
  Monitor,
} from "lucide-react"
import { Button } from "@/components/ui/button"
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

export function Header({ founderMode = false }: { founderMode?: boolean }) {
  const { user, logout, hasPermission } = useAuth()
  const router = useRouter()
  const pathname = usePathname()
  const { theme, resolvedTheme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [notifications, setNotifications] = useState<Notification[]>([])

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

  const navItems = [
    {
      label: effectiveFounder ? "Founder Command" : isStaff ? "Compliance Hub" : "Overview",
      href: effectiveFounder ? "/founder-dashboard" : isStaff ? "/dashboard" : "/client-dashboard",
      icon: effectiveFounder ? Crown : Home,
      show: true,
    },
    { label: "Wallets & FX", href: "/wallets", icon: Wallet, show: true },
    { label: "Global Remittance", href: "/remittance", icon: Send, show: true },
    { label: "Business Suite", href: "/business", icon: Store, show: true },
    { label: "TEOS Shield", href: "/security", icon: ShieldCheck, show: true },
    { label: "Proof of Reserves", href: "/proof-of-reserves", icon: FileCheck2, show: true },
    { label: "Transactions", href: "/transactions", icon: ArrowLeftRight, show: true },
    { label: "Deposit", href: "/deposit", icon: ArrowDownLeft, show: true },
    { label: "Withdraw", href: "/withdraw", icon: ArrowUpRight, show: true },
    { label: "Pi Academy", href: "/learn", icon: GraduationCap, show: true },
    { label: "RWA Marketplace", href: "/rwa", icon: Sprout, show: true },
    { label: "Social Impact", href: "/impact", icon: HeartHandshake, show: true },
    { label: "Developer Portal", href: "/developers", icon: Code2, show: true },
    { label: "Executive Suite", href: "/founder-dashboard", icon: Crown, show: isStaff },
    { label: "Approvals & Admin", href: "/admin", icon: ShieldAlert, show: effectiveFounder || hasPermission("manage_users") },
    { label: "Settlement Rails", href: "/settlement", icon: Landmark, show: effectiveFounder || hasPermission("configure_settlement") },
    { label: "Agent Network", href: "/agents", icon: Users, show: isStaff || user?.role === "agent" },
    { label: "Audit Logs", href: "/audit", icon: FileSearch, show: effectiveFounder || hasPermission("view_audit_logs") },
    { label: "API Monitor", href: "/monitoring", icon: Activity, show: isStaff },
    { label: "Legal & Terms", href: "/terms-dashboard", icon: Scale, show: true },
    { label: "Settings", href: "/settings", icon: Settings, show: true },
  ].filter((item) => item.show)

  const handleLogout = async () => {
    setDrawerOpen(false)
    if (effectiveFounder) {
      await fetch("/api/auth/founder-logout", { method: "POST" }).catch(() => {})
    }
    await logout()
    router.push("/login")
  }

  return (
    <header className="sticky top-0 z-30 h-14 bg-card/95 backdrop-blur border-b border-border px-4 lg:px-6 flex items-center justify-between gap-6">
      <div className="flex items-center gap-3 shrink-0">
        <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="h-9 w-9 lg:hidden" aria-label="Open navigation">
              <Menu className="h-5 w-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-72 p-0 flex flex-col">
            <SheetHeader className="px-5 py-4 border-b border-border text-left">
              <SheetTitle className="flex items-center gap-2.5 text-base font-bold">
                <span className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                  <Building2 className="h-4 w-4 text-primary-foreground" />
                </span>
                TEOS BankChain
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
                        ? "bg-primary text-primary-foreground"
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
                  {user?.piWalletAddress && (
                    <p className="font-mono text-[11px] text-muted-foreground truncate">
                      {user.piWalletAddress.length > 18
                        ? `${user.piWalletAddress.slice(0, 8)}…${user.piWalletAddress.slice(-6)}`
                        : user.piWalletAddress}
                    </p>
                  )}
                  <p className="text-muted-foreground capitalize">
                    {effectiveFounder ? "Founder · Pi 2FA Verified" : `${user?.role.replace("_", " ")} · Pi Auth`}
                  </p>
                </div>
                <Button variant="outline" size="sm" className="w-full justify-start" onClick={handleLogout}>
                  <LogOut className="h-4 w-4 mr-2" />
                  Disconnect Pi
                </Button>
              </div>
            )}
          </SheetContent>
        </Sheet>

        <Link
          href={effectiveFounder ? "/founder-dashboard" : isStaff ? "/dashboard" : "/client-dashboard"}
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 lg:hidden"
        >
          <span className="w-7 h-7 rounded-lg bg-primary flex items-center justify-center">
            <Building2 className="h-4 w-4 text-primary-foreground" />
          </span>
          <span className="text-base font-bold tracking-tight text-foreground">TEOS BankChain</span>
        </Link>

        <nav className="hidden lg:flex items-center gap-4 text-sm font-medium text-muted-foreground">
          <Link href="/wallets" className="hover:text-foreground transition-colors whitespace-nowrap shrink-0">
            Wallets
          </Link>
          <Link href="/remittance" className="hover:text-foreground transition-colors whitespace-nowrap shrink-0">
            Remittance
          </Link>
          <Link href="/business" className="hover:text-foreground transition-colors whitespace-nowrap shrink-0">
            Business
          </Link>
          <Link href="/rwa" className="hover:text-foreground transition-colors whitespace-nowrap shrink-0">
            RWA
          </Link>
          <Link href="/security" className="hover:text-foreground transition-colors whitespace-nowrap shrink-0">
            Shield
          </Link>
          <Link href="/proof-of-reserves" className="hover:text-foreground transition-colors whitespace-nowrap shrink-0">
            Reserves
          </Link>
        </nav>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {user && (
          <div className="hidden md:flex items-center gap-2 rounded-lg border bg-muted/40 px-2.5 py-1 text-xs">
            <span className="font-semibold text-foreground">@{user.piUsername}</span>
            {user.piWalletAddress && (
              <span className="font-mono text-[11px] text-muted-foreground">
                {user.piWalletAddress.slice(0, 6)}…{user.piWalletAddress.slice(-4)}
              </span>
            )}
          </div>
        )}
        {mounted && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="h-9 px-2.5 gap-1.5" aria-label="Theme mode">
                {theme === "system" ? (
                  <Monitor className="h-4 w-4" />
                ) : resolvedTheme === "dark" ? (
                  <Moon className="h-4 w-4" />
                ) : (
                  <Sun className="h-4 w-4" />
                )}
                <span className="hidden sm:inline text-xs capitalize">{theme || "auto"}</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => setTheme("light")}>
                <Sun className="h-4 w-4 mr-2" />
                Light Mode
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setTheme("dark")}>
                <Moon className="h-4 w-4 mr-2" />
                Dark Mode
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setTheme("system")}>
                <Monitor className="h-4 w-4 mr-2" />
                Auto (System)
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}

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
              <span className="text-sm font-semibold">Notifications</span>
              {unreadCount > 0 && (
                <button
                  onClick={() => notifications.forEach((n) => NotificationService.markAsRead(n.id))}
                  className="text-xs text-primary hover:underline flex items-center gap-1"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  Mark all read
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

        <Button
          size="sm"
          onClick={() => router.push("/deposit")}
          className="hidden sm:inline-flex whitespace-nowrap shrink-0"
        >
          Deposit Funds
        </Button>
      </div>
    </header>
  )
}
