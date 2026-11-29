"use client"

import type React from "react"
import { useEffect, useState } from "react"
import { bankingStore, useBankingStore, type PiGiftItem } from "@/lib/banking-store"
import { ConfettiCelebration } from "@/components/confetti-celebration"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Users, Gift, Split, CheckCircle2, Timer, Sparkles } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

const GIFT_THEME_STYLES: Record<PiGiftItem["theme"], string> = {
  Birthday: "from-pink-600 via-[#593B8B] to-indigo-700",
  Eid: "from-emerald-700 via-teal-700 to-amber-600",
  Christmas: "from-red-700 via-emerald-800 to-amber-700",
  Wedding: "from-amber-600 via-rose-600 to-[#593B8B]",
}

export function SocialBankingSection() {
  const state = useBankingStore()
  const { toast } = useToast()

  // Split Bill state
  const [splitTitle, setSplitTitle] = useState("Cairo Meetup Dinner")
  const [splitTotal, setSplitTotal] = useState("24")
  const [splitFriends, setSplitFriends] = useState("@cairo_pioneer, @nadia_pi, @budi_luragung")
  const [splitMode, setSplitMode] = useState<"equal" | "custom">("equal")

  // Arisan countdown
  const [nowMs, setNowMs] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])

  // Gift Pi state
  const [giftRecipient, setGiftRecipient] = useState("@nadia_pi")
  const [giftAmount, setGiftAmount] = useState("5")
  const [giftTheme, setGiftTheme] = useState<PiGiftItem["theme"]>("Eid")
  const [giftMessage, setGiftMessage] = useState("Wishing prosperity across Pi Mainnet!")
  const [showConfetti, setShowConfetti] = useState(false)

  const handleCreateSplit = (e: React.FormEvent) => {
    e.preventDefault()
    const total = Number.parseFloat(splitTotal)
    if (!Number.isFinite(total) || total <= 0) return
    const friends = splitFriends
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
    const allParticipants = ["@teos_pioneer", ...friends].map((piUsername) => ({ piUsername }))
    bankingStore.createSplitBill(splitTitle, total, allParticipants, splitMode)
    toast({
      title: "Split Bill Request Sent",
      description: `Notified ${friends.length} Pioneers for ${total} π (${splitMode} split).`,
    })
  }

  const handleSendGift = (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const gift = bankingStore.sendPiGift(giftRecipient, Number.parseFloat(giftAmount), giftTheme, giftMessage)
      setShowConfetti(true)
      toast({
        title: `Pi Gift Sent (${gift.theme})!`,
        description: `${gift.amountPi} π delivered to ${gift.recipient}.`,
      })
    } catch (err: any) {
      toast({ title: "Gift Failed", description: err.message, variant: "destructive" })
    }
  }

  return (
    <Card className="border-[#593B8B]/25">
      <ConfettiCelebration active={showConfetti} onComplete={() => setShowConfetti(false)} />

      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Users className="w-4 h-4 text-[#593B8B]" />
          TEOS Social Banking
        </CardTitle>
        <CardDescription>
          Split Bills with Pioneers · 10-Member Arisan Pi Group Savings · Animated Gift Pi Cards
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="split">
          <TabsList className="grid w-full grid-cols-3 h-auto p-1">
            <TabsTrigger value="split" className="py-2 text-xs">
              <Split className="w-3.5 h-3.5 mr-1.5" />
              Split Bill
            </TabsTrigger>
            <TabsTrigger value="arisan" className="py-2 text-xs">
              <Users className="w-3.5 h-3.5 mr-1.5" />
              Arisan Pi (10)
            </TabsTrigger>
            <TabsTrigger value="gift" className="py-2 text-xs">
              <Gift className="w-3.5 h-3.5 mr-1.5" />
              Gift Pi
            </TabsTrigger>
          </TabsList>

          {/* SPLIT BILL */}
          <TabsContent value="split" className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-5">
            <form onSubmit={handleCreateSplit} className="lg:col-span-5 space-y-3 rounded-xl border p-4">
              <div>
                <Label className="text-xs">Bill Title</Label>
                <Input value={splitTitle} onChange={(e) => setSplitTitle(e.target.value)} required />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label className="text-xs">Total (Pi)</Label>
                  <Input
                    type="number"
                    min="0.5"
                    step="0.5"
                    value={splitTotal}
                    onChange={(e) => setSplitTotal(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <Label className="text-xs">Split Mode</Label>
                  <div className="grid grid-cols-2 gap-1 mt-1">
                    {(["equal", "custom"] as const).map((m) => (
                      <Button
                        key={m}
                        type="button"
                        size="sm"
                        variant={splitMode === m ? "default" : "outline"}
                        className="h-9 text-xs capitalize"
                        onClick={() => setSplitMode(m)}
                      >
                        {m}
                      </Button>
                    ))}
                  </div>
                </div>
              </div>
              <div>
                <Label className="text-xs">Friends (@pi_username, comma separated)</Label>
                <Input value={splitFriends} onChange={(e) => setSplitFriends(e.target.value)} required />
              </div>
              <Button type="submit" className="w-full min-h-11 bg-[#593B8B] hover:bg-[#492e75] text-white">
                Send Split Bill Requests
              </Button>
            </form>

            <div className="lg:col-span-7 space-y-3">
              {state.socialBanking.splitBills.map((sb) => {
                const paidCount = sb.participants.filter((p) => p.paid).length
                const pct = Math.round((paidCount / Math.max(1, sb.participants.length)) * 100)
                return (
                  <div key={sb.id} className="rounded-xl border p-4 space-y-2.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold text-sm">{sb.title}</p>
                        <p className="text-muted-foreground">
                          Total: {sb.totalPi} π · {paidCount}/{sb.participants.length} paid
                        </p>
                      </div>
                      <Badge className={paidCount === sb.participants.length ? "bg-emerald-600 text-white" : ""}>
                        {paidCount}/{sb.participants.length} Paid
                      </Badge>
                    </div>
                    <Progress value={pct} className="h-2" />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                      {sb.participants.map((p) => (
                        <div key={p.piUsername} className="flex items-center justify-between rounded border px-2.5 py-2">
                          <span>
                            {p.piUsername} ({p.sharePi} π)
                          </span>
                          {p.paid ? (
                            <span className="text-emerald-600 font-semibold flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Paid
                            </span>
                          ) : (
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 text-[11px]"
                              onClick={() => bankingStore.markSplitParticipantPaid(sb.id, p.piUsername)}
                            >
                              Mark Paid
                            </Button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>
          </TabsContent>

          {/* GROUP SAVING - ARISAN PI */}
          <TabsContent value="arisan" className="mt-4 space-y-4">
            {state.socialBanking.arisanGroups.map((grp) => {
              const diff = Math.max(0, new Date(grp.nextDrawAt).getTime() - nowMs)
              const d = Math.floor(diff / 86400000)
              const h = Math.floor((diff % 86400000) / 3600000)
              const m = Math.floor((diff % 3600000) / 60000)
              const s = Math.floor((diff % 60000) / 1000)
              return (
                <div key={grp.id} className="rounded-xl border p-4 space-y-4 bg-muted/20">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-base">{grp.name}</h4>
                        <Badge className="bg-[#593B8B] text-white">Round {grp.currentRound} / {grp.memberCount}</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {grp.memberCount} Pioneers · {grp.monthlyContributionPi} Pi / month · Smart Contract Winner Rotation
                      </p>
                    </div>
                    <Button
                      className="min-h-11 bg-[#593B8B] hover:bg-[#492e75] text-white"
                      onClick={() => {
                        try {
                          bankingStore.contributeArisanRound(grp.id)
                          toast({
                            title: "Arisan Pi Contribution Confirmed",
                            description: `${grp.monthlyContributionPi} π contributed to pool pot (${grp.memberCount * grp.monthlyContributionPi} π).`,
                          })
                        } catch (err: any) {
                          toast({ title: "Contribution Blocked", description: err.message, variant: "destructive" })
                        }
                      }}
                    >
                      Contribute {grp.monthlyContributionPi} π
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div className="rounded-lg border bg-background p-3">
                      <p className="text-muted-foreground">Monthly Pool Pot</p>
                      <p className="text-lg font-bold text-emerald-600 tabular-nums">
                        {grp.memberCount * grp.monthlyContributionPi} π
                      </p>
                    </div>
                    <div className="rounded-lg border bg-background p-3">
                      <p className="text-muted-foreground">Next Smart Contract Winner</p>
                      <p className="text-lg font-bold text-[#593B8B] dark:text-[#c4a7f7]">{grp.nextWinner}</p>
                    </div>
                    <div className="rounded-lg border bg-background p-3">
                      <p className="text-muted-foreground flex items-center gap-1">
                        <Timer className="w-3.5 h-3.5" /> Rotation Countdown
                      </p>
                      <p className="text-base font-mono font-bold tabular-nums">
                        {d}d {h}h {m}m {s}s
                      </p>
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-semibold mb-2">10 Arisan Group Members:</p>
                    <div className="flex flex-wrap gap-1.5">
                      {grp.members.map((member) => (
                        <Badge
                          key={member}
                          variant={member === grp.nextWinner ? "default" : "outline"}
                          className={member === grp.nextWinner ? "bg-amber-500 text-white" : "text-xs"}
                        >
                          {member}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
              )
            })}
          </TabsContent>

          {/* GIFT PI */}
          <TabsContent value="gift" className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-5">
            <form onSubmit={handleSendGift} className="lg:col-span-6 space-y-3 rounded-xl border p-4">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label className="text-xs">Recipient (@pi_username)</Label>
                  <Input value={giftRecipient} onChange={(e) => setGiftRecipient(e.target.value)} required />
                </div>
                <div>
                  <Label className="text-xs">Amount (Pi)</Label>
                  <Input
                    type="number"
                    min="0.5"
                    step="0.5"
                    value={giftAmount}
                    onChange={(e) => setGiftAmount(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div>
                <Label className="text-xs">Card Design Theme</Label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-1">
                  {(["Birthday", "Eid", "Christmas", "Wedding"] as const).map((th) => (
                    <Button
                      key={th}
                      type="button"
                      size="sm"
                      variant={giftTheme === th ? "default" : "outline"}
                      className={giftTheme === th ? "bg-[#593B8B] text-white" : ""}
                      onClick={() => setGiftTheme(th)}
                    >
                      {th}
                    </Button>
                  ))}
                </div>
              </div>
              <div>
                <Label className="text-xs">Custom Gift Message</Label>
                <Input value={giftMessage} onChange={(e) => setGiftMessage(e.target.value)} required />
              </div>
              <Button type="submit" className="w-full min-h-11 bg-[#593B8B] hover:bg-[#492e75] text-white">
                <Sparkles className="w-4 h-4 mr-1.5" />
                Send Pi Gift ({giftAmount} π)
              </Button>
            </form>

            {/* Animated Preview + Recent Gifts */}
            <div className="lg:col-span-6 space-y-3">
              <div
                className={`rounded-2xl p-5 text-white bg-gradient-to-br ${GIFT_THEME_STYLES[giftTheme]} shadow-lg space-y-2`}
              >
                <div className="flex items-center justify-between">
                  <Badge className="bg-white/20 text-white border-0">{giftTheme} Gift Card</Badge>
                  <span className="font-bold text-xl tabular-nums">{giftAmount} π</span>
                </div>
                <p className="text-sm font-semibold pt-2">To: {giftRecipient}</p>
                <p className="text-xs opacity-90 italic">&ldquo;{giftMessage}&rdquo;</p>
                <p className="text-[11px] opacity-75 pt-2">Powered by TEOS BankChain · Instant Pi Mainnet Gift</p>
              </div>

              <div className="space-y-1.5">
                {state.socialBanking.piGifts.slice(0, 3).map((g) => (
                  <div key={g.id} className="flex items-center justify-between rounded-lg border px-3 py-2 text-xs">
                    <span>
                      <strong>{g.theme}</strong> → {g.recipient}
                    </span>
                    <span className="font-bold text-[#593B8B] dark:text-[#c4a7f7]">{g.amountPi} π</span>
                  </div>
                ))}
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  )
}
