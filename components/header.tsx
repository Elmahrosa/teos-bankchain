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
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { useAuth } from "@/contexts/auth-context"
import { NotificationService, type Notification } from "@/lib/notifications"

export function Header() {
  const { user, logout, hasPermission } = useAuth()
  const router = useRouter()
  const pathname = usePathname()
  const { resolvedTheme, setTheme } = useTheme()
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
  const isStaff =
    user?.role === "founder" ||
    user?.role === "bank_admin" ||
    user?.role === "compliance_officer" ||
    user?.role === "operations"

  const navItems = [
    {
      label: isStaff ? "Compliance Hub" : "Overview",
      href: isStaff ? "/dashboard" : "/client-dashboard",
      icon: Home,
      show: true,
    },
    {
      label: "Executive",
      href: "/founder-dashboard",
      icon: Crown,
      show: isStaff,
    },
    {
      label: "Wallets & FX",
      href: "/wallets",
      icon: Wallet,
      show: true,
    },
    {
      label: "Transactions",
      href: "/transactions",
      icon: ArrowLeftRight,
      show: true,
    },
    {
      label: "Deposit",
      href: "/deposit",
      icon: ArrowDownLeft,
      show: true,
    },
    {
      label: "Withdraw",
      href: "/withdraw",
      icon: ArrowUpRight,
      show: true,
    },
    {
      label: "Approvals & Admin",
      href: "/admin",
      icon: ShieldAlert,
      show: hasPermission("manage_users"),
    },
    {
      label: "Settlement Rails",
      href: "/settlement",
      icon: Landmark,
      show: hasPermission("configure_settlement"),
    },
    {
      label: "Agent Network",
      href: "/agents",
      icon: Users,
      show: user?.role !== "individual",
    },
    {
      label: "Audit Logs",
      href: "/audit",
      icon: FileSearch,
      show: hasPermission("view_audit_logs"),
    },
    {
      label: "API Monitor",
      href: "/monitoring",
      icon: Activity,
      show: isStaff,
    },
    {
      label: "Legal & Terms",
      href: "/terms-dashboard",
      icon: Scale,
      show: true,
    },
    {
      label: "Settings",
      href: "/settings",
      icon: Settings,
      show: true,
    },
  ].filter((item) => item.show)

  const handleLogout = async () => {
    setDrawerOpen(false)
    await logout()
    router.push("/login")
  }

  return (
    <header className="sticky top-0 z-30 h-14 bg-card/95 backdrop-blur border-b border-border px-4 lg:px-6 flex items-center justify-between gap-6">
      {/* Zone 1: Brand / Mobile Nav Trigger */}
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
            {user && (
              <div className="p-4 border-t border-border space-y-3">
                <div className="text-xs">
                  <p className="font-semibold text-foreground truncate">{user.name}</p>
                  <p className="text-muted-foreground capitalize">{user.role.replace("_", " ")}</p>
                </div>
                <Button variant="outline" size="sm" className="w-full justify-start" onClick={handleLogout}>
                  <LogOut className="h-4 w-4 mr-2" />
                  Sign Out
                </Button>
              </div>
            )}
          </SheetContent>
        </Sheet>

        <Link
          href={isStaff ? "/dashboard" : "/client-dashboard"}
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 lg:hidden"
        >
          <span className="w-7 h-7 rounded-lg bg-primary flex items-center justify-center">
            <Building2 className="h-4 w-4 text-primary-foreground" />
          </span>
          <span className="text-base font-bold tracking-tight text-foreground">TEOS BankChain</span>
        </Link>

        {/* Desktop breadcrumb / quick links */}
        <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-muted-foreground">
          <Link href="/wallets" className="hover:text-foreground transition-colors whitespace-nowrap shrink-0">
            Wallets
          </Link>
          <Link href="/transactions" className="hover:text-foreground transition-colors whitespace-nowrap shrink-0">
            Ledger
          </Link>
          <Link href="/features" className="hover:text-foreground transition-colors whitespace-nowrap shrink-0">
            Capabilities
          </Link>
          <Link href="/about" className="hover:text-foreground transition-colors whitespace-nowrap shrink-0">
            About
          </Link>
        </nav>
      </div>

      {/* Zone 3: Actions */}
      <div className="flex items-center gap-2 shrink-0">
        {mounted && (
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9"
            onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
            aria-label="Toggle theme"
          >
            {resolvedTheme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>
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
