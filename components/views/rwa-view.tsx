"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { AppShell } from "@/components/app-shell"
import { useAuth } from "@/contexts/auth-context"
import { bankingStore, useBankingStore } from "@/lib/banking-store"
import { SiteFooter } from "@/components/site-footer"
import { ConfettiCelebration } from "@/components/confetti-celebration"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Progress } from "@/components/ui/progress"
import { Sprout, MapPin, ArrowLeft, Globe, ShieldCheck } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

export function RwaView() {
  const { isAuthenticated, isDemoMode } = useAuth()
  const router = useRouter()
  const state = useBankingStore()
  const { toast } = useToast()

  const [buyQty, setBuyQty] = useState<Record<string, string>>({})
  const [fallbackImages, setFallbackImages] = useState<Record<string, boolean>>({})
  const [showConfetti, setShowConfetti] = useState(false)

  const piWallet = state.wallets.find((w) => w.currency === "PI")

  const handleBuy = (assetId: string) => {
    if (!isAuthenticated) {
      toast({
        title: "Pi Login Required",
        description: "Login with Pi Wallet or Try Demo Mode to purchase fractional RWA tokens.",
      })
      router.push("/login")
      return
    }
    const count = Number.parseInt(buyQty[assetId] || "1", 10)
    if (!Number.isFinite(count) || count <= 0) return
    try {
      const updated = bankingStore.buyRwaTokens(assetId, count)
      setShowConfetti(true)
      setTimeout(() => setShowConfetti(false), 3200)
      toast({
        title: isDemoMode ? "Demo Transaction Successful" : "RWA Tokens Purchased!",
        description: `Bought ${count} token(s) (${(count * 0.1).toFixed(1)}% equity) of ${updated.title}.`,
      })
      setBuyQty((prev) => ({ ...prev, [assetId]: "1" }))
    } catch (err: any) {
      toast({ title: "Purchase Failed", description: err.message, variant: "destructive" })
    }
  }

  const content = (
    <div className="space-y-6">
      <ConfettiCelebration active={showConfetti} />

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Sprout className="w-6 h-6 text-[#593B8B]" />
            Real-World Asset (RWA) Tokenization Marketplace
          </h1>
          <p className="text-sm text-muted-foreground">
            Fractional global real assets split into 1,000 Pi tokens (0.1% yield-bearing ownership per 1 π token)
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-xs px-3 py-1">
            <Globe className="w-3.5 h-3.5 mr-1.5" />
            100% Foreign Verified Assets
          </Badge>
          <Badge variant="secondary" className="text-xs px-3 py-1">
            Available Pi: {piWallet?.availableBalance.toLocaleString()} π
          </Badge>
          {!isAuthenticated && (
            <Button asChild variant="outline" size="sm" className="min-h-10">
              <Link href="/">
                <ArrowLeft className="w-4 h-4 mr-1.5" />
                Home
              </Link>
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6">
        {state.rwaAssets.map((asset) => {
          const fundedPct = Math.round((asset.soldTokens / asset.totalTokens) * 100)
          const remaining = asset.totalTokens - asset.soldTokens
          const imgSrc = fallbackImages[asset.id]
            ? asset.fallbackUrl || "https://picsum.photos/seed/rwa-asset/800/400"
            : asset.imageUrl || asset.fallbackUrl || "https://picsum.photos/seed/rwa-asset/800/400"

          return (
            <Card key={asset.id} className="overflow-hidden flex flex-col justify-between border-border shadow-sm">
              {/* REAL IMAGE HEADER - Exact 230px height, dark navy backing, zero gradient, zero floating box */}
              <div
                className="relative w-full overflow-hidden"
                style={{ height: "230px", background: "#0B1A3A" }}
              >
                <img
                  src={imgSrc}
                  alt={asset.alt || asset.title}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  onError={() => setFallbackImages((prev) => ({ ...prev, [asset.id]: true }))}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/30 pointer-events-none" />
                <Badge className="absolute top-3 left-3 bg-[#0B1A3A]/85 text-white border-white/20 text-xs">
                  {asset.category}
                </Badge>
                <Badge className="absolute top-3 right-3 bg-emerald-600 text-white text-xs font-bold">
                  APY {asset.annualYieldPct}%
                </Badge>
                <div className="absolute bottom-3 left-3 flex items-center gap-1.5 text-xs font-medium text-white bg-black/50 backdrop-blur-sm px-2.5 py-1 rounded-md">
                  <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
                  <span>1 Token = 1 π (0.1% Equity)</span>
                </div>
              </div>

              <CardHeader className="pb-2">
                <CardTitle className="text-lg font-bold">{asset.title}</CardTitle>
                <CardDescription className="text-xs flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#593B8B]" />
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
                  <Progress value={fundedPct} className="h-2.5" />
                </div>

                <div className="flex items-center justify-between text-xs border rounded-lg p-3 bg-muted/30">
                  <span className="text-muted-foreground">Your Ownership:</span>
                  <span className="font-bold text-[#593B8B] dark:text-[#b794f4] tabular-nums">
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
                    className="w-24 min-h-12 font-semibold"
                    aria-label={`Token quantity for ${asset.title}`}
                  />
                  <Button
                    className="flex-1 min-h-12 bg-[#593B8B] hover:bg-[#492e75] text-white font-semibold"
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
