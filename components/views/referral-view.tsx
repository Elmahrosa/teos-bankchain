"use client"

import { TeosPageShell } from "@/components/teos-page-shell"
import { useAuth } from "@/contexts/auth-context"
import { useBankingStore } from "@/lib/banking-store"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Share2, Copy, Users, Trophy, Gift } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

const TOP_REFERRERS = [
  { rank: 1, handle: "@cairo_whale", invited: 184, earned: 640 },
  { rank: 2, handle: "@dubai_pioneer", invited: 142, earned: 495 },
  { rank: 3, handle: "@napa_alpha", invited: 98, earned: 320 },
  { rank: 4, handle: "@manila_merchant", invited: 64, earned: 190 },
  { rank: 5, handle: "@demo_user", invited: 24, earned: 48 },
]

export function ReferralView() {
  const { user } = useAuth()
  const state = useBankingStore()
  const { toast } = useToast()

  const handle = user?.piUsername || state.v3.referralStats.code || "@demo_user"
  const cleanHandle = handle.startsWith("@") ? handle : `@${handle}`
  const refUrl = `https://teos.bank/r/${cleanHandle}`

  const copyLink = () => {
    navigator.clipboard?.writeText(refUrl)
    toast({ title: "Referral Link Copied!", description: refUrl })
  }

  return (
    <TeosPageShell>
      <div className="space-y-6">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              <Gift className="w-6 h-6 text-[#593B8B]" />
              TEOS Referral Program — Invite &amp; Earn Pi
            </h1>
            <Badge className="bg-amber-500 text-slate-950 font-semibold">{state.v3.referralStats.rankLabel}</Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Invite Pioneers with Pi Auth Only — earn up to 5 π per verified onboarding!
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card>
            <CardContent className="pt-5">
              <p className="text-xs text-muted-foreground">Pioneers Invited</p>
              <p className="text-3xl font-bold mt-1">{state.v3.referralStats.invitedCount}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-5">
              <p className="text-xs text-muted-foreground">Total Pi Earned</p>
              <p className="text-3xl font-bold mt-1 text-emerald-600">{state.v3.referralStats.earnedPi} π</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-5">
              <p className="text-xs text-muted-foreground">Global Ambassador Rank</p>
              <p className="text-3xl font-bold mt-1 text-[#593B8B] dark:text-[#c4a7f7]">{state.v3.referralStats.rankLabel}</p>
            </CardContent>
          </Card>
        </div>

        {/* Invite Link + Share */}
        <Card className="border-[#593B8B]/30">
          <CardHeader>
            <CardTitle className="text-base">Your Personal Pioneer Referral Link</CardTitle>
            <CardDescription>Share on WhatsApp, Telegram, or X</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex-1 min-w-[220px] rounded-lg border bg-muted/40 px-4 py-3 font-mono text-sm">
                {refUrl}
              </div>
              <Button className="bg-[#593B8B] text-white" onClick={copyLink}>
                <Copy className="w-4 h-4 mr-1.5" /> Copy Link
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  navigator.clipboard?.writeText(`Join TEOS BankChain with Pi Wallet and earn welcome bonus: ${refUrl}`)
                  toast({ title: "WhatsApp / Telegram Share Copied!" })
                }}
              >
                <Share2 className="w-4 h-4 mr-1.5" /> Share WhatsApp / Telegram
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div className="rounded-lg border p-3.5">
                <Badge variant="outline">Tier 1 · 1–5 Invites</Badge>
                <p className="text-lg font-bold mt-2">1 π / Pioneer</p>
              </div>
              <div className="rounded-lg border p-3.5 border-[#593B8B]/40 bg-[#593B8B]/5">
                <Badge className="bg-[#593B8B] text-white">Tier 2 · 6–20 Invites</Badge>
                <p className="text-lg font-bold mt-2">2 π / Pioneer</p>
              </div>
              <div className="rounded-lg border p-3.5 border-amber-500/40 bg-amber-500/10">
                <Badge className="bg-amber-500 text-slate-950">Tier 3 · 21+ Invites</Badge>
                <p className="text-lg font-bold mt-2">5 π / Pioneer</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Top Referrers */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-500" />
              Top 5 Global Referrers
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            {TOP_REFERRERS.map((r) => (
              <div key={r.rank} className="rounded-lg border p-3 flex items-center justify-between">
                <span className="font-mono font-semibold">#{r.rank} {r.handle}</span>
                <div className="flex items-center gap-4">
                  <span className="text-muted-foreground flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" /> {r.invited} invited
                  </span>
                  <span className="font-bold text-emerald-600">{r.earned} π earned</span>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </TeosPageShell>
  )
}
