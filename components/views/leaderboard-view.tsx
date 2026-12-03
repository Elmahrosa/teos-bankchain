"use client"

import { useState } from "react"
import Link from "next/link"
import { TeosPageShell } from "@/components/teos-page-shell"
import { useBankingStore } from "@/lib/banking-store"
import { useAuth } from "@/contexts/auth-context"
import { useLiveMarket } from "@/hooks/use-live-market"
import { FinancialDisclaimer } from "@/components/financial-disclaimer"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Trophy, Medal, Award, Crown, Sprout, HeartHandshake, Lock, Wallet } from "lucide-react"

const DEMO_LEADERBOARD_PIONEERS = [
  { rank: 1, handle: "@founder_pi", country: "Egypt", piLocked: 42500, charityPi: 1200, rwaTokens: 320, badge: "TEOS Founder" },
  { rank: 2, handle: "@cairo_whale", country: "Egypt", piLocked: 28400, charityPi: 840, rwaTokens: 215, badge: "RWA Whale" },
  { rank: 3, handle: "@dubai_pioneer", country: "UAE", piLocked: 21950, charityPi: 620, rwaTokens: 188, badge: "Early Pioneer" },
  { rank: 4, handle: "@napa_alpha", country: "USA", piLocked: 18300, charityPi: 510, rwaTokens: 164, badge: "RWA Whale" },
  { rank: 5, handle: "@riyadh_treasury", country: "Saudi Arabia", piLocked: 14640, charityPi: 430, rwaTokens: 120, badge: "Vault Master" },
  { rank: 6, handle: "@lagos_builder", country: "Nigeria", piLocked: 11200, charityPi: 390, rwaTokens: 96, badge: "Community Hero" },
  { rank: 7, handle: "@manila_merchant", country: "Philippines", piLocked: 8890, charityPi: 310, rwaTokens: 82, badge: "Pi Merchant" },
  { rank: 8, handle: "@paris_node", country: "France", piLocked: 6750, charityPi: 275, rwaTokens: 64, badge: "Early Pioneer" },
  { rank: 9, handle: "@alexandria_dev", country: "Egypt", piLocked: 5120, charityPi: 210, rwaTokens: 48, badge: "Vault Master" },
  { rank: 10, handle: "@demo_user", country: "Global", piLocked: 1251, charityPi: 45, rwaTokens: 10, badge: "Demo Pioneer" },
]

export function LeaderboardView() {
  const { isDemoMode, isAuthenticated, user } = useAuth()
  const { telemetry, explorer } = useLiveMarket()
  const state = useBankingStore()
  const [sortBy, setSortBy] = useState<"locked" | "charity" | "rwa">("locked")

  const userRwa = state.rwaAssets.reduce((s, a) => s + a.userTokensOwned, 0)
  const demoRows = [...DEMO_LEADERBOARD_PIONEERS]
    .map((p) => (p.handle === "@demo_user" ? { ...p, rwaTokens: userRwa || p.rwaTokens } : p))
    .sort((a, b) =>
      sortBy === "locked" ? b.piLocked - a.piLocked : sortBy === "charity" ? b.charityPi - a.charityPi : b.rwaTokens - a.rwaTokens,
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
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
                <Crown className="w-6 h-6 text-amber-500" />
                TEOS Global Pioneer Leaderboard
              </h1>
              {isDemoMode ? (
                <Badge className="bg-amber-500 text-slate-950 font-bold">DEMO - NOT REAL MONEY</Badge>
              ) : (
                <Badge className="bg-primary text-primary-foreground">On-Chain Telemetry</Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              Verified Pioneer rankings by Vault Liquidity, Humanitarian Impact, and Foreign RWA Ownership.
            </p>
          </div>
        </div>

        {isDemoMode ? (
          <Tabs value={sortBy} onValueChange={(v) => setSortBy(v as any)}>
            <TabsList className="grid w-full max-w-md grid-cols-3">
              <TabsTrigger value="locked" className="text-xs">
                <Lock className="w-3.5 h-3.5 mr-1.5" /> Pi Locked
              </TabsTrigger>
              <TabsTrigger value="charity" className="text-xs">
                <HeartHandshake className="w-3.5 h-3.5 mr-1.5" /> Charity Impact
              </TabsTrigger>
              <TabsTrigger value="rwa" className="text-xs">
                <Sprout className="w-3.5 h-3.5 mr-1.5" /> RWA Owned
              </TabsTrigger>
            </TabsList>

            <TabsContent value={sortBy} className="mt-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Demo Pioneer Simulation Leaderboard</CardTitle>
                  <CardDescription>Simulated preview data for @demo_user</CardDescription>
                </CardHeader>
                <CardContent className="space-y-2.5">
                  {demoRows.map((p, idx) => (
                    <div
                      key={p.handle}
                      className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5 text-xs ${
                        idx === 0
                          ? "border-amber-500/50 bg-amber-500/10"
                          : p.handle === "@demo_user"
                            ? "border-accent/40 bg-accent/5"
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
                          <p className="text-muted-foreground">Charity</p>
                          <p className="font-bold text-sm text-rose-600 dark:text-rose-400">{p.charityPi} π</p>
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
        ) : (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Live On-Chain Leaderboard</CardTitle>
              <CardDescription>
                Real Mode only displays verified on-chain balances and platform telemetry ({telemetry?.realUserCount ?? 0} verified users).
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {isAuthenticated && user ? (
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div>
                    <p className="font-bold text-sm font-mono">@{user.piUsername}</p>
                    <p className="text-muted-foreground">Verified Pi Pioneer Session</p>
                  </div>
                  <div className="flex items-center gap-6 tabular-nums">
                    <div className="text-right">
                      <p className="text-muted-foreground">Live Explorer Balance</p>
                      <p className="font-bold text-sm">
                        {explorer.balancePi !== null ? `${explorer.balancePi.toLocaleString()} π` : "Connect Wallet"}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-muted-foreground">Foreign RWA</p>
                      <p className="font-bold text-sm text-emerald-600">{userRwa} tokens</p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-dashed p-6 text-center space-y-3">
                  <Wallet className="w-8 h-8 text-muted-foreground mx-auto" />
                  <p className="text-sm font-medium">No data yet - Connect Pi Wallet</p>
                  <p className="text-xs text-muted-foreground max-w-md mx-auto">
                    Connect your Pi Wallet inside Pi Browser to verify your live on-chain balance and appear in verified rankings.
                  </p>
                  <Button asChild className="min-h-12 bg-primary hover:bg-primary/90 text-primary-foreground">
                    <Link href="/login">Connect Pi Wallet</Link>
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        <FinancialDisclaimer />
      </div>
    </TeosPageShell>
  )
}
