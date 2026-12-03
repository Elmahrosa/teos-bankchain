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
    <Card className="hairline-card gap-0 bg-card py-0">
      <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-border p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-accent" />
          <CardTitle className="font-serif text-2xl font-medium text-foreground">Live Pi Network Activity</CardTitle>
        </div>
        {isDemoMode ? (
          <Badge className="rounded-[2px] border-accent/40 bg-accent/10 font-mono text-[0.55rem] font-medium uppercase tracking-[0.12em] text-foreground">
            DEMO ACTIVITY - NOT REAL
          </Badge>
        ) : (
          <Badge className="gap-1.5 rounded-[2px] border-primary/40 bg-primary/10 font-mono text-[0.55rem] font-medium uppercase tracking-[0.12em] text-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" />
            REAL LEDGER
          </Badge>
        )}
      </CardHeader>

      <CardContent className="space-y-2.5 p-5 sm:p-6">
        {isDemoMode ? (
          <>
            <div className="border border-accent/40 bg-accent/10 px-3 py-2 font-mono text-[0.58rem] uppercase leading-relaxed tracking-[0.1em] text-foreground">
              DEMO ACTIVITY - NOT REAL · Sandbox transactions from @demo_user only
            </div>
            {state.transactions.slice(0, maxRows).map((tx) => (
              <div
                key={tx.id}
                className="flex items-center justify-between gap-3 border border-border bg-muted/30 px-3 py-2 text-xs"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-foreground">
                    <span className="font-mono text-[0.65rem] uppercase tracking-[0.08em] text-accent">@demo_user</span>{" "}
                    {tx.description}
                  </p>
                  <p className="font-mono text-[0.55rem] uppercase tracking-[0.1em] text-muted-foreground">
                    {new Date(tx.createdAt).toLocaleString()}
                  </p>
                </div>
                <Badge variant="secondary" className="shrink-0 gap-1 rounded-[2px] font-mono text-[0.6rem] font-bold tabular-nums">
                  {tx.amount} {tx.currency}
                  <ArrowUpRight className="w-3 h-3 text-accent" />
                </Badge>
              </div>
            ))}
          </>
        ) : loading ? (
          <div className="space-y-2">
            <Skeleton className="h-12 w-full rounded-[4px]" />
            <Skeleton className="h-12 w-full rounded-[4px]" />
            <Skeleton className="h-12 w-full rounded-[4px]" />
          </div>
        ) : activities.length === 0 ? (
          <div className="space-y-3 border border-dashed border-border p-6 text-center">
            <p className="text-xs text-muted-foreground">
              No activity yet. Connect Pi Wallet and make your first transaction.
            </p>
            <Button asChild className="min-h-12 bg-primary font-mono text-[0.65rem] uppercase tracking-[0.12em] text-primary-foreground hover:bg-primary/90">
              <Link href="/login">
                <Wallet className="w-4 h-4" />
                Connect Pi Wallet
              </Link>
            </Button>
          </div>
        ) : (
          activities.slice(0, maxRows).map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-3 border border-border bg-muted/30 px-3 py-2 text-xs"
            >
              <div className="min-w-0">
                <p className="truncate font-medium text-foreground">
                  <span className="font-mono text-[0.65rem] uppercase tracking-[0.08em] text-accent">@{item.username}</span>{" "}
                  {item.action}
                </p>
                <div className="flex items-center gap-2 font-mono text-[0.55rem] uppercase tracking-[0.1em] text-muted-foreground">
                  <span>{new Date(item.createdAt).toLocaleString()}</span>
                  <span>·</span>
                  <a
                    href={item.explorerUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-0.5 text-foreground underline decoration-accent underline-offset-2 hover:text-accent"
                  >
                    {item.txHash.slice(0, 10)}…
                    <ExternalLink className="w-2.5 h-2.5" />
                  </a>
                </div>
              </div>
              <Badge variant="secondary" className="shrink-0 gap-1 rounded-[2px] font-mono text-[0.6rem] font-bold tabular-nums">
                {item.amount}
                <ArrowUpRight className="w-3 h-3 text-primary" />
              </Badge>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  )
}
