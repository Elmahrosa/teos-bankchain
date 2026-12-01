"use client"

import type React from "react"
import { useAuth } from "@/contexts/auth-context"
import { AppShell } from "@/components/app-shell"
import { Header } from "@/components/header"
import { SiteFooter } from "@/components/site-footer"
import { Button } from "@/components/ui/button"
import { Play, ShieldCheck } from "lucide-react"
import Link from "next/link"

export function TeosPageShell({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading, enterDemoMode } = useAuth()

  if (isLoading || isAuthenticated) {
    return <AppShell>{children}</AppShell>
  }

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Header />
      <div className="border-b bg-amber-500/10 border-amber-500/30 px-4 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2 max-w-full">
        <span className="font-medium flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-[#593B8B]" />
          Exploring TEOS V11.3.1 Preview — Launch Pi Auth or Try Instant Demo Mode to execute live actions.
        </span>
        <div className="flex items-center gap-2">
          <Button size="sm" className="h-8 bg-amber-500 hover:bg-amber-600 text-slate-950 font-semibold" onClick={enterDemoMode}>
            <Play className="w-3.5 h-3.5 mr-1" />
            Try Demo Mode
          </Button>
          <Button size="sm" variant="outline" className="h-8" asChild>
            <Link href="/login">Login with Pi</Link>
          </Button>
        </div>
      </div>
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">{children}</main>
      <SiteFooter />
    </div>
  )
}
