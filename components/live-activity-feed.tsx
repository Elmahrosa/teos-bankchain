"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ArrowUpRight, Sparkles } from "lucide-react"

interface FeedEntry {
  id: string
  actor: string
  action: string
  amount: string
  timeAgo: string
}

const POOL_EVENTS: Array<Omit<FeedEntry, "id" | "timeAgo">> = [
  { actor: "@alex_pioneer", action: "bought Napa Valley Vineyard RWA", amount: "10 Pi" },
  { actor: "@sara_cairo", action: "donated to OMNI PI Charity", amount: "5 Pi" },
  { actor: "@ahmed_dubai", action: "locked Pi in 90-Day Smart Vault", amount: "50 Pi" },
  { actor: "@lina_london", action: "swapped Pi -> USDT on Exchange", amount: "25 Pi" },
  { actor: "@omar_riyadh", action: "ordered iPhone 16 in TEOS Shop", amount: "1,200 Pi" },
  { actor: "@maya_paris", action: "minted Upper Egypt Gold RWA", amount: "15 Pi" },
  { actor: "@john_nyc", action: "booked Cairo -> Dubai Flight", amount: "35 Pi" },
  { actor: "@fatima_lagos", action: "bought TEOS IPO Coins", amount: "100 TEOS" },
]

export function LiveActivityFeed({ compact = false }: { compact?: boolean }) {
  const [items, setItems] = useState<FeedEntry[]>([
    { id: "f1", actor: "@alex_pioneer", action: "bought Napa Valley Vineyard RWA", amount: "10 Pi", timeAgo: "Just now" },
    { id: "f2", actor: "@sara_cairo", action: "donated to OMNI PI Charity", amount: "5 Pi", timeAgo: "12s ago" },
    { id: "f3", actor: "@ahmed_dubai", action: "locked Pi in 90-Day Smart Vault", amount: "50 Pi", timeAgo: "28s ago" },
    { id: "f4", actor: "@lina_london", action: "swapped Pi -> USDT on Exchange", amount: "25 Pi", timeAgo: "45s ago" },
    { id: "f5", actor: "@omar_riyadh", action: "ordered Coffee Beans in TEOS Shop", amount: "5 Pi", timeAgo: "1m ago" },
  ])

  useEffect(() => {
    let idx = 0
    const timer = setInterval(() => {
      idx = (idx + 1) % POOL_EVENTS.length
      const next = POOL_EVENTS[idx]
      setItems((prev) => [
        { ...next, id: `live_${Date.now()}`, timeAgo: "Just now" },
        ...prev.slice(0, compact ? 3 : 4).map((p, i) => ({
          ...p,
          timeAgo: `${(i + 1) * 15}s ago`,
        })),
      ])
    }, 5000)
    return () => clearInterval(timer)
  }, [compact])

  return (
    <Card className="border-primary/20 bg-card/95">
      <CardHeader className="pb-3 flex flex-row items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#593B8B]" />
          <CardTitle className="text-base">Live Pi Network Activity</CardTitle>
        </div>
        <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          LIVE
        </Badge>
      </CardHeader>
      <CardContent className="space-y-2.5">
        {items.map((item) => (
          <div
            key={item.id}
            className="flex items-center justify-between gap-3 rounded-lg border bg-muted/30 px-3 py-2 text-xs transition-all"
          >
            <div className="min-w-0">
              <p className="truncate font-medium text-foreground">
                <span className="font-semibold text-[#593B8B] dark:text-[#b794f4]">{item.actor}</span> {item.action}
              </p>
              <p className="text-[11px] text-muted-foreground">{item.timeAgo}</p>
            </div>
            <Badge variant="secondary" className="shrink-0 font-bold tabular-nums gap-1">
              {item.amount}
              <ArrowUpRight className="w-3 h-3 text-emerald-600" />
            </Badge>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}
