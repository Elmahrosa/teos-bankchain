"use client"

import { useState } from "react"
import { TeosPageShell } from "@/components/teos-page-shell"
import { useBankingStore } from "@/lib/banking-store"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Trophy, Medal, Award, Crown, Sprout, HeartHandshake, Lock } from "lucide-react"

const TOP_LOCKED_PIONEERS = [
  { rank: 1, handle: "@founder_pi", country: "Egypt", piLocked: 42500, omniPi: 1200, rwaTokens: 320, badge: "TEOS Founder" },
  { rank: 2, handle: "@cairo_whale", country: "Egypt", piLocked: 28400, omniPi: 840, rwaTokens: 215, badge: "RWA Whale" },
  { rank: 3, handle: "@dubai_pioneer", country: "UAE", piLocked: 21950, omniPi: 620, rwaTokens: 188, badge: "Early Pioneer" },
  { rank: 4, handle: "@napa_alpha", country: "USA", piLocked: 18300, omniPi: 510, rwaTokens: 164, badge: "RWA Whale" },
  { rank: 5, handle: "@riyadh_treasury", country: "Saudi Arabia", piLocked: 14640, omniPi: 430, rwaTokens: 120, badge: "Vault Master" },
  { rank: 6, handle: "@lagos_builder", country: "Nigeria", piLocked: 11200, omniPi: 390, rwaTokens: 96, badge: "Community Hero" },
  { rank: 7, handle: "@manila_merchant", country: "Philippines", piLocked: 8890, omniPi: 310, rwaTokens: 82, badge: "Pi Merchant" },
  { rank: 8, handle: "@paris_node", country: "France", piLocked: 6750, omniPi: 275, rwaTokens: 64, badge: "Early Pioneer" },
  { rank: 9, handle: "@alexandria_dev", country: "Egypt", piLocked: 5120, omniPi: 210, rwaTokens: 48, badge: "Vault Master" },
  { rank: 10, handle: "@demo_user", country: "Global", piLocked: 1251, omniPi: 45, rwaTokens: 10, badge: "Active Pioneer" },
]

export function LeaderboardView() {
  const state = useBankingStore()
  const [sortBy, setSortBy] = useState<"locked" | "omni" | "rwa">("locked")

  const userRwa = state.rwaAssets.reduce((s, a) => s + a.userTokensOwned, 0)
  const sortedRows = [...TOP_LOCKED_PIONEERS]
    .map((p) => (p.handle === "@demo_user" ? { ...p, rwaTokens: userRwa || p.rwaTokens } : p))
    .sort((a, b) =>
      sortBy === "locked" ? b.piLocked - a.piLocked : sortBy === "omni" ? b.omniPi - a.omniPi : b.rwaTokens - a.rwaTokens,
    )

  const rankIcon = (idx: number) => {
    if (idx === 0) return <Trophy className="w-5 h-5 text-amber-500" />
    if (idx === 1) return <Medal className="w-5 h-5 text-slate-400" />
    if (idx === 2) return <Award className="w-5 h-5 text-amber-700" />
    return <span className="w-5 text-center font-bold text-muted-foreground">#{idx + 1}</span>
  }

  return (
    <TeosPageShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
                <Crown className="w-6 h-6 text-amber-500" />
                TEOS Global Pioneer Leaderboard
              </h1>
              <Badge className="bg-[#593B8B] text-white">Top 10 Verified</Badge>
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              Top Pioneers ranked by Pi Locked in Vaults, OMNI PI Humanitarian Impact, and Foreign RWA Ownership.
            </p>
          </div>
        </div>

        <Tabs value={sortBy} onValueChange={(v) => setSortBy(v as any)}>
          <TabsList className="grid w-full max-w-md grid-cols-3">
            <TabsTrigger value="locked" className="text-xs">
              <Lock className="w-3.5 h-3.5 mr-1.5" /> Pi Locked
            </TabsTrigger>
            <TabsTrigger value="omni" className="text-xs">
              <HeartHandshake className="w-3.5 h-3.5 mr-1.5" /> OMNI PI
            </TabsTrigger>
            <TabsTrigger value="rwa" className="text-xs">
              <Sprout className="w-3.5 h-3.5 mr-1.5" /> RWA Owned
            </TabsTrigger>
          </TabsList>

          <TabsContent value={sortBy} className="mt-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Top 10 Global Pioneers</CardTitle>
                <CardDescription>Live ranking synchronized with Pi Network Vaults, Foreign RWA &amp; OMNI PI Ledger</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {sortedRows.map((p, idx) => (
                  <div
                    key={p.handle}
                    className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5 text-xs ${
                      idx === 0
                        ? "border-amber-500/50 bg-amber-500/10"
                        : p.handle === "@demo_user"
                          ? "border-[#593B8B]/40 bg-[#593B8B]/5"
                          : ""
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 flex justify-center">{rankIcon(idx)}</div>
                      <div>
                        <p className="font-bold text-sm flex items-center gap-2">
                          <span className="font-mono">{p.handle}</span>
                          <Badge variant="outline" className="text-[10px]">
                            {p.badge}
                          </Badge>
                        </p>
                        <p className="text-muted-foreground">{p.country}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-6 tabular-nums">
                      <div className="text-right">
                        <p className="text-muted-foreground">Pi Locked</p>
                        <p className="font-bold text-sm">{p.piLocked.toLocaleString()} π</p>
                      </div>
                      <div className="text-right">
                        <p className="text-muted-foreground">OMNI PI</p>
                        <p className="font-bold text-sm text-rose-600 dark:text-rose-400">{p.omniPi} π</p>
                      </div>
                      <div className="text-right">
                        <p className="text-muted-foreground">Foreign RWA</p>
                        <p className="font-bold text-sm text-emerald-600">{p.rwaTokens} tokens</p>
                      </div>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </TeosPageShell>
  )
}
