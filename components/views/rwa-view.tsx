"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { AppShell } from "@/components/app-shell"
import { useAuth } from "@/contexts/auth-context"
import { bankingStore, useBankingStore } from "@/lib/banking-store"
import { SiteFooter } from "@/components/site-footer"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Progress } from "@/components/ui/progress"
import { Sprout, Coins, Sun, MapPin, ArrowLeft } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

export function RwaView() {
  const { isAuthenticated } = useAuth()
  const router = useRouter()
  const state = useBankingStore()
  const { toast } = useToast()

  const [buyQty, setBuyQty] = useState<Record<string, string>>({})

  const piWallet = state.wallets.find((w) => w.currency === "PI")

  const handleBuy = (assetId: string) => {
    if (!isAuthenticated) {
      toast({
        title: "Pi Login Required",
        description: "Login with Pi Wallet to purchase fractional RWA tokens.",
      })
      router.push("/login")
      return
    }
    const count = Number.parseInt(buyQty[assetId] || "1", 10)
    if (!Number.isFinite(count) || count <= 0) return
    try {
      const updated = bankingStore.buyRwaTokens(assetId, count)
      toast({
        title: "RWA Tokens Purchased!",
        description: `Bought ${count} token(s) (${(count * 0.1).toFixed(1)}% ownership) of ${updated.title}.`,
      })
      setBuyQty((prev) => ({ ...prev, [assetId]: "1" }))
    } catch (err: any) {
      toast({ title: "Purchase Failed", description: err.message, variant: "destructive" })
    }
  }

  const content = (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Sprout className="w-6 h-6 text-primary" />
            Real-World Asset (RWA) Tokenization Marketplace
          </h1>
          <p className="text-sm text-muted-foreground">
            Fractional real assets split into 1,000 Pi tokens (0.1% yield-bearing ownership per 1 π token)
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="text-xs px-3 py-1">
            Available Pi: {piWallet?.availableBalance.toLocaleString()} π
          </Badge>
          {!isAuthenticated && (
            <Button asChild variant="outline" size="sm">
              <Link href="/">
                <ArrowLeft className="w-4 h-4 mr-1.5" />
                Home
              </Link>
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {state.rwaAssets.map((asset) => {
          const fundedPct = Math.round((asset.soldTokens / asset.totalTokens) * 100)
          const remaining = asset.totalTokens - asset.soldTokens
          return (
            <Card key={asset.id} className="overflow-hidden flex flex-col justify-between">
              <div className="h-32 bg-gradient-to-br from-emerald-900 via-primary/80 to-amber-700 p-4 flex flex-col justify-between text-white">
                <div className="flex items-center justify-between">
                  <Badge className="bg-black/30 text-white border-white/20 text-[11px]">{asset.category}</Badge>
                  <Badge className="bg-emerald-500/80 text-white text-[11px]">APY {asset.annualYieldPct}%</Badge>
                </div>
                <div className="flex items-center gap-1.5 text-xs opacity-90">
                  {asset.slug.includes("solar") ? (
                    <Sun className="w-4 h-4" />
                  ) : asset.slug.includes("gold") ? (
                    <Coins className="w-4 h-4" />
                  ) : (
                    <Sprout className="w-4 h-4" />
                  )}
                  <span>1 Token = 1 π (0.1% Equity)</span>
                </div>
              </div>

              <CardHeader className="pb-2">
                <CardTitle className="text-base">{asset.title}</CardTitle>
                <CardDescription className="text-xs flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" />
                  {asset.location}
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Funding Progress</span>
                    <span className="font-semibold tabular-nums">
                      {asset.soldTokens} / {asset.totalTokens} π ({fundedPct}%)
                    </span>
                  </div>
                  <Progress value={fundedPct} className="h-2" />
                </div>

                <div className="flex items-center justify-between text-xs border rounded-lg p-2.5 bg-muted/30">
                  <span className="text-muted-foreground">Your Ownership:</span>
                  <span className="font-bold text-primary tabular-nums">
                    {asset.userTokensOwned} tokens ({(asset.userTokensOwned * 0.1).toFixed(1)}%)
                  </span>
                </div>

                <div className="flex gap-2">
                  <Input
                    type="number"
                    min="1"
                    max={Math.max(1, remaining)}
                    value={buyQty[asset.id] || "1"}
                    onChange={(e) => setBuyQty((prev) => ({ ...prev, [asset.id]: e.target.value }))}
                    className="w-20 h-9"
                  />
                  <Button
                    className="flex-1 h-9"
                    disabled={remaining <= 0}
                    onClick={() => handleBuy(asset.id)}
                  >
                    Buy with Pi
                  </Button>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )

  if (isAuthenticated) {
    return <AppShell>{content}</AppShell>
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">{content}</main>
      <SiteFooter />
    </div>
  )
}
