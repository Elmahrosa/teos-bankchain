"use client"

import { Home, Wallet, BarChart3, Settings, LayoutDashboard, ShieldAlert, Sprout } from "lucide-react"
import { usePathname, useRouter } from "next/navigation"
import { useAuth } from "@/contexts/auth-context"

export function BottomNav({ founderMode = false }: { founderMode?: boolean }) {
  const pathname = usePathname()
  const router = useRouter()
  const { user } = useAuth()

  const effectiveFounder = founderMode || pathname?.startsWith("/founder-dashboard") || user?.role === "founder"

  const getNavItems = () => {
    if (effectiveFounder || user?.role === "bank_admin") {
      return [
        { icon: LayoutDashboard, label: "Founder", path: "/founder-dashboard" },
        { icon: ShieldAlert, label: "Admin", path: "/admin" },
        { icon: Wallet, label: "Wallets", path: "/wallets" },
        { icon: Settings, label: "Settings", path: "/settings" },
      ]
    }

    if (user?.role === "compliance_officer" || user?.role === "operations") {
      return [
        { icon: ShieldAlert, label: "Compliance", path: "/dashboard" },
        { icon: Wallet, label: "Wallets", path: "/wallets" },
        { icon: BarChart3, label: "Ledger", path: "/transactions" },
        { icon: Settings, label: "Settings", path: "/settings" },
      ]
    }

    return [
      { icon: Home, label: "Home", path: "/client-dashboard" },
      { icon: Wallet, label: "Wallets", path: "/wallets" },
      { icon: Sprout, label: "RWA", path: "/rwa" },
      { icon: Settings, label: "Settings", path: "/settings" },
    ]
  }

  const navItems = getNavItems()

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-card/95 backdrop-blur border-t border-border z-30 lg:hidden">
      <div className="flex items-center justify-around h-14 px-2">
        {navItems.map((item) => {
          const isActive = pathname === item.path || pathname?.startsWith(item.path + "/")
          return (
            <button
              key={item.label}
              onClick={() => router.push(item.path)}
              className={`flex flex-col items-center justify-center gap-0.5 flex-1 h-full transition-colors whitespace-nowrap ${
                isActive ? "text-primary" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <item.icon className="h-4 w-4" />
              <span className="text-[11px] font-medium">{item.label}</span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}
