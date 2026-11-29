"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/contexts/auth-context"
import { Building2 } from "lucide-react"

export function HomeView() {
  const { isAuthenticated, isLoading, user } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (isLoading) return
    if (!isAuthenticated || !user) {
      router.replace("/login")
      return
    }
    if (user.role === "founder") {
      router.replace("/founder-dashboard")
    } else if (user.role === "individual" || user.role === "business") {
      router.replace("/client-dashboard")
    } else {
      router.replace("/dashboard")
    }
  }, [isAuthenticated, isLoading, user, router])

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="text-center space-y-4">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-primary flex items-center justify-center shadow-sm">
          <Building2 className="w-7 h-7 text-primary-foreground" />
        </div>
        <div className="space-y-1">
          <p className="font-semibold text-base">TEOS BankChain</p>
          <p className="text-xs text-muted-foreground">Preparing your banking workspace...</p>
        </div>
      </div>
    </div>
  )
}
