"use client"

import Link from "next/link"
import { TeosPageShell } from "@/components/teos-page-shell"
import { bankingStore, useBankingStore, type V3ToV10State } from "@/lib/banking-store"
import { useAuth } from "@/contexts/auth-context"
import { useLiveMarket } from "@/hooks/use-live-market"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Building2, Users, Sparkles, Crown, Coins } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

const ROOMS: Array<{ id: V3ToV10State["metaverse"]["activeRoom"]; desc: string }> = [
  { id: "Main Lobby", desc: "Grand marble concourse with 24/7 AI Pi Banker reception & live liquidity ticker." },
  { id: "RWA Gallery", desc: "Virtual exhibition hall showcasing Napa Valley, Upper Egypt Gold, Nile Solar & Dubai Marina assets." },
  { id: "Gold Vault Room", desc: "High-security 24K bullion gallery displaying your Aswan physical gold allocation." },
  { id: "VIP Lounge", desc: "Executive lounge reserved for TEOS PRO & Mythic NFT Pioneers." },
]

const AVATARS: V3ToV10State["metaverse"]["selectedAvatar"][] = [
  "Pioneer Male",
  "Pioneer Female",
  "Robot",
  "Gold Lion",
]

export function MetaverseView() {
  const { isDemoMode } = useAuth()
  const { telemetry } = useLiveMarket()
  const state = useBankingStore()
  const { toast } = useToast()
  const mv = state.v3.metaverse

  const liveOnlineCount = isDemoMode ? mv.liveVisitors : (telemetry?.activeVisitors ?? 0)

  return (
    <TeosPageShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
                <Building2 className="w-6 h-6 text-accent" />
                TEOS Metaverse Bank — Virtual Branch
              </h1>
              <Badge className="bg-emerald-600 text-white">
                ● {liveOnlineCount} {isDemoMode ? "Demo Visitors" : "Live Online"}
              </Badge>
              {isDemoMode && (
                <Badge className="bg-amber-500 text-slate-950 font-bold">DEMO - NOT REAL MONEY</Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              Walk through our 3D-inspired Virtual Bank Rooms, inspect Foreign RWA Gallery walls, and customize your Avatar.
            </p>
          </div>
          <Badge variant="outline" className="text-xs px-3 py-1.5">
            Active Avatar: <strong className="ml-1">{mv.selectedAvatar}</strong>
          </Badge>
        </div>

        {/* 3D-Style Virtual Bank Lobby Hero */}
        <Card className="overflow-hidden border-accent/30">
          <div className="relative h-72 sm:h-80 w-full bg-slate-950 overflow-hidden">
            <img
              src="https://images.unsplash.com/photo-1554469384-e58fac16e23a?w=1200&q=80"
              alt="TEOS Metaverse Bank Lobby"
              loading="lazy"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover opacity-75"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0B1A3A] via-[#0B1A3A]/55 to-transparent p-6 flex flex-col justify-between text-white">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Badge className="bg-amber-400 text-slate-950 font-bold">ROOM: {mv.activeRoom.toUpperCase()}</Badge>
                <div className="flex items-center gap-2 bg-black/50 backdrop-blur px-3 py-1.5 rounded-full text-xs">
                  <Users className="w-3.5 h-3.5 text-emerald-400" />
                  <span>
                    {liveOnlineCount} {liveOnlineCount === 1 ? "Pioneer is" : "Pioneers are"} active right now
                  </span>
                </div>
              </div>
              <div className="space-y-2 max-w-2xl">
                <h2 className="text-2xl font-bold">{mv.activeRoom}</h2>
                <p className="text-xs sm:text-sm text-white/85">
                  {ROOMS.find((r) => r.id === mv.activeRoom)?.desc}
                </p>
                {isDemoMode ? (
                  <div className="flex items-center gap-2 pt-1">
                    {["CW", "EP", "DQ", "NA", "DP"].map((init) => (
                      <span
                        key={init}
                        className="w-7 h-7 rounded-full bg-primary border border-amber-400/60 text-[10px] font-bold flex items-center justify-center"
                      >
                        {init}
                      </span>
                    ))}
                    <span className="text-[11px] text-white/75">Demo simulation lobby</span>
                  </div>
                ) : (
                  <p className="text-[11px] text-emerald-300 font-medium pt-1">
                    Real-time session counter powered by TEOS Telemetry ({telemetry?.realUserCount ?? 0} verified accounts)
                  </p>
                )}
              </div>
            </div>
          </div>
        </Card>

        {/* Rooms & Avatar Selector */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Card className="lg:col-span-8">
            <CardHeader>
              <CardTitle className="text-base">Virtual Bank Rooms</CardTitle>
              <CardDescription>Select a room to teleport inside the Metaverse branch</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {ROOMS.map((r) => (
                <div
                  key={r.id}
                  className={`rounded-xl border p-4 space-y-2 ${
                    mv.activeRoom === r.id ? "border-2 border-accent bg-accent/5" : ""
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <p className="font-bold text-sm flex items-center gap-1.5">
                      {r.id === "VIP Lounge" && <Crown className="w-4 h-4 text-amber-500" />}
                      {r.id === "Gold Vault Room" && <Coins className="w-4 h-4 text-amber-500" />}
                      {r.id}
                    </p>
                    {mv.activeRoom === r.id && <Badge className="bg-emerald-600 text-white text-[10px]">Current</Badge>}
                  </div>
                  <p className="text-xs text-muted-foreground">{r.desc}</p>
                  <Button
                    variant={mv.activeRoom === r.id ? "secondary" : "default"}
                    className={`min-h-12 w-full ${mv.activeRoom !== r.id ? "bg-primary text-primary-foreground" : ""}`}
                    onClick={() => {
                      bankingStore.setMetaverseState({ activeRoom: r.id })
                      toast({ title: `Entered ${r.id}` })
                    }}
                  >
                    Enter Room
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="lg:col-span-4">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-500" />
                Avatar Selector
              </CardTitle>
              <CardDescription>Displays your active Metaverse identity</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {AVATARS.map((av) => (
                <Button
                  key={av}
                  variant={mv.selectedAvatar === av ? "default" : "outline"}
                  className={`w-full min-h-12 justify-between ${mv.selectedAvatar === av ? "bg-primary text-primary-foreground" : ""}`}
                  onClick={() => {
                    bankingStore.setMetaverseState({ selectedAvatar: av })
                    toast({ title: `Avatar Changed: ${av}` })
                  }}
                >
                  <span>{av}</span>
                  {mv.selectedAvatar === av && <Badge className="bg-amber-400 text-slate-950 text-[10px]">Active</Badge>}
                </Button>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* RWA Gallery Virtual Wall */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">RWA Gallery Virtual Wall — Foreign Assets Only</CardTitle>
            <CardDescription>Inspect fractional Foreign RWA exhibitions directly inside the Metaverse gallery</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {state.rwaAssets.map((a) => (
              <div key={a.id} className="rounded-xl border overflow-hidden flex flex-col">
                <div className="h-36 bg-slate-900">
                  <img
                    src={a.imageUrl || a.fallbackUrl || ""}
                    alt={a.title}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-3 text-xs space-y-1 flex-1 flex flex-col justify-between">
                  <div>
                    <p className="font-bold line-clamp-1">{a.title}</p>
                    <p className="text-muted-foreground">{a.location}</p>
                  </div>
                  <div className="flex items-center justify-between pt-2">
                    <Badge className="bg-emerald-600 text-white">{a.annualYieldPct}% APY</Badge>
                    <Link href="/rwa" className="text-accent font-semibold hover:underline">
                      1 Token = {a.pricePerTokenPi} π
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </TeosPageShell>
  )
}
