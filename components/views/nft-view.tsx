"use client"

import { useState } from "react"
import { TeosPageShell } from "@/components/teos-page-shell"
import { bankingStore, useBankingStore } from "@/lib/banking-store"
import { useAuth } from "@/contexts/auth-context"
import { isPiBrowser, isPiBrowserEnvironment, piPay } from "@/src/pi"
import { FinancialDisclaimer } from "@/components/financial-disclaimer"
import { ConfettiCelebration } from "@/components/confetti-celebration"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Sparkles, Crown, Tag } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

export function NftView() {
  const { isDemoMode, isAuthenticated } = useAuth()
  const state = useBankingStore()
  const { toast } = useToast()
  const [tab, setTab] = useState<"market" | "mine">("market")
  const [showConfetti, setShowConfetti] = useState(false)

  const rarityColor = (r: string) => {
    if (r === "Mythic") return "bg-rose-600 text-white"
    if (r === "Legendary") return "bg-amber-500 text-slate-950 font-bold"
    if (r === "Epic") return "bg-primary text-primary-foreground"
    return "bg-sky-600 text-white"
  }

  const displayed = tab === "market" ? state.v3.nfts : isDemoMode ? state.v3.nfts.filter((n) => n.owned) : []

  const handleBuyNft = async (id: string, name: string, rarity: string, pricePi: number) => {
    if (!isAuthenticated) {
      toast({ title: "Connect Pi Wallet First", description: "Sign in with Pi Network or Demo Mode.", variant: "destructive" })
      return
    }
    if (!isDemoMode) {
      if (!isPiBrowser() || !isPiBrowserEnvironment()) {
        toast({
          title: "Pi Browser Required",
          description: "Open TEOS BankChain in Pi Browser to mint utility passes with real Pi.",
          variant: "destructive",
        })
        return
      }
      try {
        const res = await piPay(pricePi, `Mint TEOS NFT: ${name}`, { nftId: id })
        setShowConfetti(true)
        toast({ title: "NFT Mint Payment Submitted", description: `TxID: ${res.txid || res.paymentId}` })
      } catch (err: unknown) {
        toast({ title: "Mint Cancelled", description: err instanceof Error ? err.message : "Payment failed.", variant: "destructive" })
      }
      return
    }

    try {
      bankingStore.buyNft(id)
      setShowConfetti(true)
      toast({ title: "DEMO - NOT REAL MONEY: NFT Minted", description: `${name} (${rarity})` })
    } catch (err: unknown) {
      toast({ title: "Mint Failed", description: err instanceof Error ? err.message : "Insufficient demo balance.", variant: "destructive" })
    }
  }

  return (
    <TeosPageShell>
      <ConfettiCelebration active={showConfetti} onComplete={() => setShowConfetti(false)} />
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
                <Crown className="w-6 h-6 text-amber-500" />
                TEOS NFT Collection — Pioneer Utility Badges
              </h1>
              {isDemoMode ? (
                <Badge className="bg-amber-400 text-[#0B1A3A] font-bold">DEMO - NOT REAL MONEY</Badge>
              ) : (
                <Badge className="bg-primary text-primary-foreground">Pi SDK Collectible Mint</Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              Collect Mythic, Legendary, and Epic badges for fee rebates, VIP Metaverse access, and staking boosts.
            </p>
          </div>
        </div>

        <Tabs value={tab} onValueChange={(v) => setTab(v as "market" | "mine")}>
          <TabsList className="h-12">
            <TabsTrigger value="market" className="min-h-10">All Collection ({state.v3.nfts.length})</TabsTrigger>
            <TabsTrigger value="mine" className="min-h-10">
              My NFTs ({isDemoMode ? state.v3.nfts.filter((n) => n.owned).length : 0})
            </TabsTrigger>
          </TabsList>

          <TabsContent value={tab} className="mt-4">
            {displayed.length === 0 ? (
              <Card className="border-dashed">
                <CardContent className="py-10 text-center text-sm text-muted-foreground">
                  No minted NFTs in this wallet yet.
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {displayed.map((nft) => (
                  <Card key={nft.id} className="overflow-hidden flex flex-col border-accent/20">
                    <div className="h-48 w-full bg-slate-950 overflow-hidden">
                      <img
                        src={nft.imageUrl}
                        alt={nft.name}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          e.currentTarget.src = nft.fallbackUrl
                        }}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between">
                        <Badge className={rarityColor(nft.rarity)}>{nft.rarity}</Badge>
                        {isDemoMode && nft.owned && <Badge variant="outline" className="text-emerald-600 border-emerald-500/40">Demo Owned</Badge>}
                      </div>
                      <CardTitle className="text-base mt-1">{nft.name}</CardTitle>
                      <CardDescription className="text-xs">TEOS Pioneer Genesis Utility Pass</CardDescription>
                    </CardHeader>
                    <CardContent className="mt-auto space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xl font-bold text-accent">{nft.pricePi.toLocaleString()} π</span>
                        {isDemoMode && nft.listedForSale && <Badge className="bg-amber-500 text-slate-950 text-[10px]">Listed</Badge>}
                      </div>
                      {!(isDemoMode && nft.owned) ? (
                        <Button
                          className="w-full min-h-12 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold"
                          onClick={() => handleBuyNft(nft.id, nft.name, nft.rarity, nft.pricePi)}
                        >
                          <Sparkles className="w-4 h-4 mr-1.5" />
                          {isDemoMode ? "Demo Mint with Pi" : "Mint via Pi SDK"}
                        </Button>
                      ) : (
                        <Button
                          variant="outline"
                          className="w-full min-h-12"
                          onClick={() => {
                            bankingStore.toggleListNftForSale(nft.id)
                            toast({ title: nft.listedForSale ? "Removed from Sale" : "Listed on TEOS NFT Market!" })
                          }}
                        >
                          <Tag className="w-4 h-4 mr-1.5" />
                          {nft.listedForSale ? "Unlist Sale" : "List for Sale"}
                        </Button>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>

        <FinancialDisclaimer extraText="Digital collectibles carry market volatility and have no guaranteed resale floor." />
      </div>
    </TeosPageShell>
  )
}
