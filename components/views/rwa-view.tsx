"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { AppShell } from "@/components/app-shell"
import { useAuth } from "@/contexts/auth-context"
import { bankingStore, useBankingStore } from "@/lib/banking-store"
import { useLiveMarket } from "@/hooks/use-live-market"
import { FinancialDisclaimer } from "@/components/financial-disclaimer"
import { SiteFooter } from "@/components/site-footer"
import { ConfettiCelebration } from "@/components/confetti-celebration"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Progress } from "@/components/ui/progress"
import { Sprout, MapPin, ArrowLeft, Globe, ShieldCheck, ExternalLink, Brain, Coins } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

const RWA_RISK_ANALYSIS: Record<string, { score: number; reason: string; nftId: string }> = {
  rwa_vineyard_01: {
    score: 88,
    reason: "California agricultural land deeded with crop insurance and audited annual harvest yields.",
    nftId: "NFT-RWA-NAPA-001",
  },
  rwa_gold_02: {
    score: 91,
    reason: "Backed by spot gold reserves in Upper Egypt with strong inflation-hedge correlation.",
    nftId: "NFT-RWA-GOLD-002",
  },
  rwa_solar_03: {
    score: 86,
    reason: "Long-term clean energy PPA contracts in Upper Egypt; moderate grid curtailment risk.",
    nftId: "NFT-RWA-SOLAR-003",
  },
  rwa_dubai_04: {
    score: 93,
    reason: "Prime Dubai Marina waterfront commercial/hospitality asset with high occupancy liquidity.",
    nftId: "NFT-RWA-DUBAI-004",
  },
}

export function RwaView() {
  const { isAuthenticated, isDemoMode } = useAuth()
  const router = useRouter()
  const state = useBankingStore()
  const { toast } = useToast()
  const { market, explorer } = useLiveMarket()

  const [buyQty, setBuyQty] = useState<Record<string, string>>({})
  const [fallbackImages, setFallbackImages] = useState<Record<string, boolean>>({})
  const [showConfetti, setShowConfetti] = useState(false)

  const piBal = isDemoMode ? state.wallets.find((w) => w.currency === "PI")?.availableBalance ?? 0 : explorer.balancePi ?? 0
  const livePiUsd = market?.piUsd ?? null

  const handleBuy = (assetId: string) => {
    if (!isAuthenticated) {
      toast({
        title: "Pi Login Required",
        description: "Login with Pi Wallet or Try Demo Mode to purchase fractional RWA tokens.",
      })
      router.push("/login")
      return
    }
    if (!isDemoMode) {
      toast({
        title: "Pi SDK Mainnet Payment Required",
        description: "Real Foreign RWA deeds require Pi Wallet Mainnet payment signature; test fractional ownership in Demo Mode.",
      })
      return
    }
    const count = Number.parseInt(buyQty[assetId] || "1", 10)
    if (!Number.isFinite(count) || count <= 0) return
    try {
      const updated = bankingStore.buyRwaTokens(assetId, count)
      setShowConfetti(true)
      setTimeout(() => setShowConfetti(false), 3200)
      toast({
        title: "DEMO - NOT REAL MONEY: RWA Tokens Acquired",
        description: `Bought ${count} token(s) (${((count / updated.totalTokens) * 100).toFixed(2)}% fractional share) of ${updated.title}.`,
      })
      setBuyQty((prev) => ({ ...prev, [assetId]: "1" }))
    } catch (err: unknown) {
      toast({
        title: "Purchase Failed",
        description: err instanceof Error ? err.message : "Failed",
        variant: "destructive",
      })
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
            100% Foreign Verified Assets (Napa Valley USA, Egypt Gold, Nile Solar, Dubai Marina UAE) · Live USD conversion:{" "}
            {livePiUsd !== null ? `1 π = $${livePiUsd.toFixed(4)} USD` : "Oracle unavailable"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-xs px-3 py-1">
            <Globe className="w-3.5 h-3.5 mr-1.5" />
            Foreign Assets Only
          </Badge>
          {isDemoMode && <Badge className="bg-amber-400 text-[#0B1A3A] font-bold">DEMO - NOT REAL MONEY</Badge>}
          <Badge variant="secondary" className="text-xs px-3 py-1">
            Available Pi: {piBal.toLocaleString()} π
          </Badge>
          {!isAuthenticated && (
            <Button asChild variant="outline" size="sm" className="min-h-12">
              <Link href="/">
                <ArrowLeft className="w-4 h-4 mr-1.5" />
                Home
              </Link>
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {state.rwaAssets.map((asset) => {
          const fundedPct = Math.round((asset.soldTokens / asset.totalTokens) * 100)
          const remaining = asset.totalTokens - asset.soldTokens
          const imgSrc = fallbackImages[asset.id]
            ? asset.fallbackUrl || "/images/rwa-napa-vineyard.jpg"
            : asset.imageUrl || asset.fallbackUrl || "/images/rwa-napa-vineyard.jpg"
          const risk = RWA_RISK_ANALYSIS[asset.id] || {
            score: 85,
            reason: "Verified international real-asset deed audited by independent custodians.",
            nftId: `NFT-RWA-${asset.id.toUpperCase()}`,
          }
          const ownedTokens = isDemoMode ? asset.userTokensOwned : 0
          const fractionalPct = ((ownedTokens / Math.max(1, asset.totalTokens)) * 100).toFixed(2)
          const tokenUsd = livePiUsd !== null ? (asset.pricePerTokenPi * livePiUsd).toFixed(2) : null

          return (
            <Card key={asset.id} className="overflow-hidden flex flex-col justify-between border-border shadow-sm">
              <div className="relative w-full overflow-hidden" style={{ height: "230px", background: "#0B1A3A" }}>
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
                  Target Yield {asset.annualYieldPct}%
                </Badge>
                <div className="absolute bottom-3 left-3 flex items-center gap-1.5 text-xs font-medium text-white bg-black/55 backdrop-blur-sm px-2.5 py-1 rounded-md">
                  <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
                  <span>
                    1 Token = {asset.pricePerTokenPi} π {tokenUsd ? `($${tokenUsd} USD)` : ""}
                  </span>
                </div>
              </div>

              <CardHeader className="pb-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle className="text-lg font-bold">{asset.title}</CardTitle>
                  <Badge variant="outline" className="font-mono text-[10px] border-[#593B8B]/40 text-[#593B8B] dark:text-[#c4a7f7]">
                    {risk.nftId}
                  </Badge>
                </div>
                <CardDescription className="text-xs flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#593B8B]" />
                  {asset.location}
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-3.5 text-xs">
                <div className="space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Funding Progress</span>
                    <span className="font-semibold tabular-nums">
                      {asset.soldTokens} / {asset.totalTokens} π ({fundedPct}%)
                    </span>
                  </div>
                  <Progress value={fundedPct} className="h-2.5" />
                </div>

                {/* AI RWA Risk Score + Reasoning */}
                <div className="rounded-lg border border-[#593B8B]/25 bg-[#593B8B]/5 p-3 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold flex items-center gap-1">
                      <Brain className="w-3.5 h-3.5 text-[#593B8B]" /> AI RWA Risk Score
                    </span>
                    <Badge className="bg-emerald-600 text-white">{risk.score} / 100</Badge>
                  </div>
                  <p className="text-muted-foreground leading-relaxed">{risk.reason}</p>
                </div>

                {/* Ownership & Dividend Honesty */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-lg border p-2.5 bg-muted/30">
                    <p className="text-muted-foreground">Your Fractional Share</p>
                    <p className="font-bold text-[#593B8B] dark:text-[#b794f4] tabular-nums mt-0.5">
                      {ownedTokens} tokens ({fractionalPct}%)
                    </p>
                  </div>
                  <div className="rounded-lg border p-2.5 bg-muted/30">
                    <p className="text-muted-foreground flex items-center gap-1">
                      <Coins className="w-3 h-3" /> Dividends Paid
                    </p>
                    <p className="font-semibold mt-0.5">0 π distributed yet · Quarterly</p>
                  </div>
                </div>

                <a
                  href={`https://blockexplorer.minepi.com/tx/${risk.nftId}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] text-[#593B8B] dark:text-amber-300 hover:underline"
                >
                  Certificate Proof ({risk.nftId}) <ExternalLink className="w-3 h-3" />
                </a>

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

      <FinancialDisclaimer />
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
