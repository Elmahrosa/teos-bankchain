"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { useAuth } from "@/contexts/auth-context"
import { useBankingStore } from "@/lib/banking-store"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { ArrowUpRight, ExternalLink, Sparkles, Wallet } from "lucide-react"

interface RealActivityRow {
  id: string
  username: string
  action: string
  amount: string
  txHash: string
  explorerUrl: string
  createdAt: string
}

export function LiveActivityFeed({ compact = false }: { compact?: boolean }) {
  const { isDemoMode } = useAuth()
  const state = useBankingStore()
  const [activities, setActivities] = useState<RealActivityRow[]>([])
  const [loading, setLoading] = useState(true)

  const loadActivities = useCallback(async () => {
    if (isDemoMode) {
      setLoading(false)
      return
    }
    try {
      const res = await fetch("/api/activities", { cache: "no-store" })
      if (res.ok) {
        const data = await res.json()
        setActivities(Array.isArray(data?.activities) ? data.activities : [])
      }
    } catch (err) {
      console.error("[LiveActivityFeed] Failed to load real activities:", err)
    } finally {
      setLoading(false)
    }
  }, [isDemoMode])

  useEffect(() => {
    loadActivities()
    if (isDemoMode) return
    const timer = setInterval(loadActivities, 30_000)
    return () => clearInterval(timer)
  }, [loadActivities, isDemoMode])

  const maxRows = compact ? 4 : 6

  return (
    <Card className="border-primary/20 bg-card/95">
      <CardHeader className="pb-3 flex flex-row items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#593B8B]" />
          <CardTitle className="text-base">Live Pi Network Activity</CardTitle>
        </div>
        {isDemoMode ? (
          <Badge className="bg-amber-500 text-slate-950 font-bold text-[10px]">
            DEMO ACTIVITY - NOT REAL
          </Badge>
        ) : (
          <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            REAL LEDGER
          </Badge>
        )}
      </CardHeader>

      <CardContent className="space-y-2.5">
        {isDemoMode ? (
          <>
            <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
              DEMO ACTIVITY - NOT REAL · Sandbox transactions from @demo_user only
            </div>
            {state.transactions.slice(0, maxRows).map((tx) => (
              <div
                key={tx.id}
                className="flex items-center justify-between gap-3 rounded-lg border bg-muted/30 px-3 py-2 text-xs"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-foreground">
                    <span className="font-semibold text-[#593B8B] dark:text-[#b794f4]">@demo_user</span>{" "}
                    {tx.description}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {new Date(tx.createdAt).toLocaleString()}
                  </p>
                </div>
                <Badge variant="secondary" className="shrink-0 font-bold tabular-nums gap-1">
                  {tx.amount} {tx.currency}
                  <ArrowUpRight className="w-3 h-3 text-amber-500" />
                </Badge>
              </div>
            ))}
          </>
        ) : loading ? (
          <div className="space-y-2">
            <Skeleton className="h-12 w-full rounded-lg" />
            <Skeleton className="h-12 w-full rounded-lg" />
            <Skeleton className="h-12 w-full rounded-lg" />
          </div>
        ) : activities.length === 0 ? (
          <div className="rounded-xl border border-dashed p-6 text-center space-y-3">
            <p className="text-xs text-muted-foreground">
              No activity yet. Connect Pi Wallet and make your first transaction.
            </p>
            <Button asChild className="min-h-12 bg-[#593B8B] hover:bg-[#492e75] text-white font-semibold">
              <Link href="/login">
                <Wallet className="w-4 h-4 mr-2" />
                Connect Pi Wallet
              </Link>
            </Button>
          </div>
        ) : (
          activities.slice(0, maxRows).map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-3 rounded-lg border bg-muted/30 px-3 py-2 text-xs"
            >
              <div className="min-w-0">
                <p className="truncate font-medium text-foreground">
                  <span className="font-semibold text-[#593B8B] dark:text-[#b794f4]">@{item.username}</span>{" "}
                  {item.action}
                </p>
                <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                  <span>{new Date(item.createdAt).toLocaleString()}</span>
                  <span>·</span>
                  <a
                    href={item.explorerUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-0.5 font-mono text-[#593B8B] dark:text-amber-300 hover:underline"
                  >
                    {item.txHash.slice(0, 10)}…
                    <ExternalLink className="w-2.5 h-2.5" />
                  </a>
                </div>
              </div>
              <Badge variant="secondary" className="shrink-0 font-bold tabular-nums gap-1">
                {item.amount}
                <ArrowUpRight className="w-3 h-3 text-emerald-600" />
              </Badge>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  )
}
