"use client"

import { useState } from "react"
import { TeosPageShell } from "@/components/teos-page-shell"
import { bankingStore, useBankingStore } from "@/lib/banking-store"
import { ConfettiCelebration } from "@/components/confetti-celebration"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Sparkles, Crown, Tag } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

export function NftView() {
  const state = useBankingStore()
  const { toast } = useToast()
  const [tab, setTab] = useState<"market" | "mine">("market")
  const [showConfetti, setShowConfetti] = useState(false)

  const rarityColor = (r: string) => {
    if (r === "Mythic") return "bg-rose-600 text-white"
    if (r === "Legendary") return "bg-amber-500 text-slate-950 font-bold"
    if (r === "Epic") return "bg-[#593B8B] text-white"
    return "bg-sky-600 text-white"
  }

  const displayed = tab === "market" ? state.v3.nfts : state.v3.nfts.filter((n) => n.owned)

  return (
    <TeosPageShell>
      <ConfettiCelebration active={showConfetti} onComplete={() => setShowConfetti(false)} />
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
                <Crown className="w-6 h-6 text-amber-500" />
                TEOS NFT Collection — Pioneer Utility Badges
              </h1>
              <Badge className="bg-[#593B8B] text-white">On-Chain Collectibles</Badge>
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              Collect Mythic, Legendary, and Epic badges for fee rebates, VIP Metaverse access, and staking boosts.
            </p>
          </div>
        </div>

        <Tabs value={tab} onValueChange={(v) => setTab(v as any)}>
          <TabsList>
            <TabsTrigger value="market">All Collection ({state.v3.nfts.length})</TabsTrigger>
            <TabsTrigger value="mine">My NFTs ({state.v3.nfts.filter((n) => n.owned).length})</TabsTrigger>
          </TabsList>

          <TabsContent value={tab} className="mt-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {displayed.map((nft) => (
                <Card key={nft.id} className="overflow-hidden flex flex-col border-[#593B8B]/20">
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
                      {nft.owned && <Badge variant="outline" className="text-emerald-600 border-emerald-500/40">Owned</Badge>}
                    </div>
                    <CardTitle className="text-base mt-1">{nft.name}</CardTitle>
                    <CardDescription className="text-xs">TEOS Pioneer Genesis Utility Pass</CardDescription>
                  </CardHeader>
                  <CardContent className="mt-auto space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xl font-bold text-[#593B8B] dark:text-[#c4a7f7]">{nft.pricePi.toLocaleString()} π</span>
                      {nft.listedForSale && <Badge className="bg-amber-500 text-slate-950 text-[10px]">Listed</Badge>}
                    </div>
                    {!nft.owned ? (
                      <Button
                        className="w-full bg-[#593B8B] hover:bg-[#492e75] text-white"
                        onClick={() => {
                          try {
                            bankingStore.buyNft(nft.id)
                            setShowConfetti(true)
                            toast({ title: "NFT Minted to Wallet!", description: `${nft.name} (${nft.rarity})` })
                          } catch (err: any) {
                            toast({ title: "Mint Failed", description: err.message, variant: "destructive" })
                          }
                        }}
                      >
                        <Sparkles className="w-4 h-4 mr-1.5" /> Buy with Pi
                      </Button>
                    ) : (
                      <Button
                        variant="outline"
                        className="w-full"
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
          </TabsContent>
        </Tabs>
      </div>
    </TeosPageShell>
  )
}
