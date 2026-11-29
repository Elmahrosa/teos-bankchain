"use client"

import { Home, Wallet, HeartHandshake, User, LayoutDashboard, ShieldAlert, Sprout, BarChart3, Settings } from "lucide-react"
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
        { icon: ShieldAlert, label: "Shield", path: "/security" },
        { icon: Wallet, label: "Wallet", path: "/wallets" },
        { icon: Sprout, label: "RWA", path: "/rwa" },
        { icon: Settings, label: "Profile", path: "/settings" },
      ]
    }

    if (user?.role === "compliance_officer" || user?.role === "operations") {
      return [
        { icon: ShieldAlert, label: "Compliance", path: "/dashboard" },
        { icon: Wallet, label: "Wallet", path: "/wallets" },
        { icon: BarChart3, label: "Ledger", path: "/transactions" },
        { icon: HeartHandshake, label: "Impact", path: "/impact" },
        { icon: Settings, label: "Profile", path: "/settings" },
      ]
    }

    return [
      { icon: Home, label: "Home", path: "/client-dashboard" },
      { icon: Wallet, label: "Wallet", path: "/wallets" },
      { icon: Sprout, label: "RWA", path: "/rwa" },
      { icon: HeartHandshake, label: "Impact", path: "/impact" },
      { icon: User, label: "Profile", path: "/settings" },
    ]
  }

  const navItems = getNavItems()

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-card/95 backdrop-blur border-t border-border z-30 lg:hidden">
      <div className="flex items-center justify-around h-16 px-1.5">
        {navItems.map((item) => {
          const isActive = pathname === item.path || pathname?.startsWith(item.path + "/")
          return (
            <button
              key={item.label}
              onClick={() => router.push(item.path)}
              className={`relative flex flex-col items-center justify-center gap-0.5 flex-1 min-h-12 h-full rounded-lg transition-colors whitespace-nowrap ${
                isActive
                  ? "text-[#593B8B] dark:text-[#b794f4] font-semibold"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {isActive && (
                <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full bg-[#593B8B] dark:bg-[#b794f4]" />
              )}
              <item.icon className="h-5 w-5" />
              <span className="text-xs font-medium">{item.label}</span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}
