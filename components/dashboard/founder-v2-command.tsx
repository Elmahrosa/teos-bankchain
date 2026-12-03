"use client"

import type React from "react"
import { useEffect, useState } from "react"
import { bankingStore, useBankingStore } from "@/lib/banking-store"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Globe,
  Sparkles,
  Megaphone,
  AlertOctagon,
  PauseCircle,
  PlayCircle,
  Wrench,
  Activity,
} from "lucide-react"
import { useToast } from "@/hooks/use-toast"

const WORLD_NODES = [
  { name: "Indonesia", code: "ID", cx: 585, cy: 205, volume: "142,800 π", color: "#10B981" },
  { name: "Egypt", code: "EG", cx: 392, cy: 138, volume: "98,420 π", color: "var(--chart-1)" },
  { name: "Nigeria", code: "NG", cx: 342, cy: 175, volume: "64,190 π", color: "#F59E0B" },
  { name: "Philippines", code: "PH", cx: 618, cy: 172, volume: "51,340 π", color: "#3B82F6" },
]

const LIVE_TICKER_EVENTS = [
  "Jakarta → Cairo: 24.5 π settled in 1.82s ($0.01 fee)",
  "Lagos → Riyadh: 15.0 π settled in 2.04s ($0.01 fee)",
  "Manila → Bandung: 8.2 π Business Link checkout",
  "Cairo → Alexandria: 50.0 π Smart Vault locked (18% APY)",
  "Surabaya → Lagos: 18.0 π Global Remittance delivered",
]

export function FounderV2Command() {
  const state = useBankingStore()
  const { toast } = useToast()

  const [tickerIdx, setTickerIdx] = useState(0)
  const [announcementText, setAnnouncementText] = useState("")
  const [emergencyReason, setEmergencyReason] = useState(
    state.platformControls.pauseReason || "Scheduled Pi Mainnet Bridge Security Verification",
  )
  const [goldApyApplied, setGoldApyApplied] = useState(false)

  useEffect(() => {
    const id = setInterval(() => {
      setTickerIdx((prev) => (prev + 1) % LIVE_TICKER_EVENTS.length)
    }, 2800)
    return () => clearInterval(id)
  }, [])

  const handleBroadcast = (e: React.FormEvent) => {
    e.preventDefault()
    if (!announcementText.trim()) return
    bankingStore.broadcastAnnouncement(announcementText)
    toast({
      title: "Broadcast Sent to All Users",
      description: "In-app notification & live platform banner updated immediately.",
    })
    setAnnouncementText("")
  }

  return (
    <div className="space-y-5">
      {/* Live World Map + Founder AI Insight */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-7 border-accent/30">
          <CardHeader className="pb-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base flex items-center gap-2">
                  <Globe className="w-4 h-4 text-accent" />
                  Live Global Corridor Map
                </CardTitle>
                <CardDescription>
                  Real-time transaction nodes: Indonesia, Egypt, Nigeria, Philippines
                </CardDescription>
              </div>
              <Badge className="bg-emerald-600 text-white animate-pulse">
                <Activity className="w-3 h-3 mr-1" />
                Live Telemetry
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="rounded-xl border bg-slate-950 p-3 overflow-hidden relative">
              <svg viewBox="0 0 760 320" className="w-full h-52 sm:h-60" role="img" aria-label="Live World Transaction Map">
                {/* Subtle Grid */}
                <g stroke="#1e293b" strokeWidth="0.7">
                  <line x1="0" y1="80" x2="760" y2="80" />
                  <line x1="0" y1="160" x2="760" y2="160" />
                  <line x1="0" y1="240" x2="760" y2="240" />
                  <line x1="190" y1="0" x2="190" y2="320" />
                  <line x1="380" y1="0" x2="380" y2="320" />
                  <line x1="570" y1="0" x2="570" y2="320" />
                </g>

                {/* Stylized World Continents Silhouette */}
                <g fill="#1e293b" stroke="#334155" strokeWidth="1">
                  {/* Americas */}
                  <path d="M90,70 L185,60 L210,120 L165,155 L195,215 L155,285 L125,260 L135,190 L95,140 Z" />
                  {/* Europe & Africa */}
                  <path d="M315,55 L415,48 L430,98 L398,118 L428,155 L402,252 L352,258 L322,190 L308,145 L330,108 Z" />
                  {/* Asia & Nusantara */}
                  <path d="M430,52 L645,45 L675,115 L625,165 L565,172 L515,155 L465,138 L432,102 Z" />
                  {/* Indonesia Archipelago + Australia */}
                  <path d="M555,196 L622,196 L632,216 L552,216 Z" />
                  <path d="M585,236 L655,234 L665,278 L585,282 Z" />
                </g>

                {/* Live Corridor Arcs */}
                <g fill="none" stroke="var(--chart-1)" strokeWidth="1.5" strokeDasharray="4 4" opacity="0.75">
                  <path d="M585,205 Q485,110 392,138" />
                  <path d="M392,138 Q365,150 342,175" />
                  <path d="M585,205 Q605,180 618,172" />
                  <path d="M342,175 Q480,120 618,172" />
                </g>

                {/* Pulsing Corridor Hubs */}
                {WORLD_NODES.map((node) => (
                  <g key={node.code}>
                    <circle cx={node.cx} cy={node.cy} r="14" fill={node.color} opacity="0.22">
                      <animate attributeName="r" values="9;18;9" dur="2.2s" repeatCount="indefinite" />
                    </circle>
                    <circle cx={node.cx} cy={node.cy} r="5.5" fill={node.color} stroke="#ffffff" strokeWidth="1.5" />
                    <text x={node.cx + 9} y={node.cy + 4} fill="#e2e8f0" fontSize="11" fontWeight="600">
                      {node.name}
                    </text>
                  </g>
                ))}
              </svg>

              {/* Live Popping Transaction Bar */}
              <div className="mt-2 rounded-lg bg-slate-900/90 border border-slate-800 px-3 py-2 flex items-center justify-between text-xs text-slate-200">
                <span className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                  <strong className="text-emerald-400">LIVE TX:</strong>
                  <span className="font-mono">{LIVE_TICKER_EVENTS[tickerIdx]}</span>
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              {WORLD_NODES.map((n) => (
                <div key={n.code} className="rounded-lg border p-2.5">
                  <p className="text-muted-foreground">{n.name}</p>
                  <p className="font-bold tabular-nums">{n.volume}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Founder AI Insight + One-Click Announcements */}
        <div className="lg:col-span-5 space-y-5">
          <Card className="border-amber-500/40 bg-amber-500/5">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-600" />
                Founder AI Insight
              </CardTitle>
              <CardDescription className="text-xs">Real-time yield &amp; demand strategy recommendation</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <p className="font-medium text-sm leading-relaxed">
                &ldquo;Today, RWA Gold is most popular. Suggest increase APY to 8.5% to attract more.&rdquo;
              </p>
              <div className="flex items-center justify-between gap-2">
                <Badge variant="outline" className="border-amber-500/40">
                  Gold Reserve Surge (+34%)
                </Badge>
                <Button
                  size="sm"
                  disabled={goldApyApplied}
                  onClick={() => {
                    setGoldApyApplied(true)
                    bankingStore.broadcastAnnouncement("RWA Gold Vault APY boosted to 8.5% for 48 hours!")
                    toast({
                      title: "Gold RWA APY Updated to 8.5%",
                      description: "Pioneers notified via TEOS broadcast.",
                    })
                  }}
                >
                  {goldApyApplied ? "8.5% APY Applied" : "Apply 8.5% APY"}
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-accent" />
                One-Click Announcements
              </CardTitle>
              <CardDescription className="text-xs">
                Broadcast global alerts directly to all Pioneer notification bells &amp; headers
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <form onSubmit={handleBroadcast} className="space-y-2.5">
                <Input
                  placeholder="e.g., Pi Mainnet Corridor Maintenance at 02:00 UTC"
                  value={announcementText}
                  onChange={(e) => setAnnouncementText(e.target.value)}
                  required
                />
                <Button type="submit" className="w-full min-h-11 bg-primary hover:bg-primary/90 text-primary-foreground">
                  <Megaphone className="w-4 h-4 mr-2" />
                  Broadcast to All Users
                </Button>
              </form>
              {state.platformControls.announcements[0] && (
                <p className="text-[11px] text-muted-foreground truncate">
                  Latest: {state.platformControls.announcements[0].message}
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Emergency Platform Controls */}
      <Card className="border-destructive/40 bg-destructive/5">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base flex items-center gap-2 text-destructive">
                <AlertOctagon className="w-4 h-4" />
                Founder Emergency Platform Controls
              </CardTitle>
              <CardDescription>
                Instantly pause all outbound Pi/Fiat payments or activate global maintenance mode with reason
              </CardDescription>
            </div>
            <div className="flex gap-2">
              <Badge variant={state.platformControls.paymentsPaused ? "destructive" : "secondary"}>
                Payments: {state.platformControls.paymentsPaused ? "PAUSED" : "ACTIVE"}
              </Badge>
              <Badge variant={state.platformControls.maintenanceMode ? "destructive" : "secondary"}>
                Maintenance: {state.platformControls.maintenanceMode ? "ON" : "OFF"}
              </Badge>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <div>
            <Label className="text-xs">Action / Maintenance Reason (Shown Globally to Pioneers)</Label>
            <Input
              value={emergencyReason}
              onChange={(e) => setEmergencyReason(e.target.value)}
              placeholder="Enter reason before pausing payments or enabling maintenance..."
              className="mt-1 bg-background"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <Button
              variant="destructive"
              className="min-h-11"
              onClick={() => {
                bankingStore.setEmergencyControls({
                  paymentsPaused: true,
                  pauseReason: emergencyReason,
                })
                toast({ title: "All Payments Paused", description: emergencyReason, variant: "destructive" })
              }}
            >
              <PauseCircle className="w-4 h-4 mr-1.5" />
              Pause All Payments
            </Button>
            <Button
              variant="outline"
              className="min-h-11 bg-background border-emerald-500/40 text-emerald-700 dark:text-emerald-300"
              onClick={() => {
                bankingStore.setEmergencyControls({
                  paymentsPaused: false,
                  maintenanceMode: false,
                })
                toast({ title: "Payments Resumed", description: "Normal Mainnet & Fiat rails restored." })
              }}
            >
              <PlayCircle className="w-4 h-4 mr-1.5" />
              Resume All Payments
            </Button>
            <Button
              variant={state.platformControls.maintenanceMode ? "secondary" : "outline"}
              className="min-h-11 bg-background"
              onClick={() => {
                const next = !state.platformControls.maintenanceMode
                bankingStore.setEmergencyControls({
                  maintenanceMode: next,
                  pauseReason: emergencyReason,
                })
                toast({
                  title: next ? "Maintenance Mode Enabled" : "Maintenance Mode Disabled",
                  description: emergencyReason,
                })
              }}
            >
              <Wrench className="w-4 h-4 mr-1.5" />
              {state.platformControls.maintenanceMode ? "Disable Maintenance Mode" : "Enable Maintenance Mode"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
