"use client"

import type React from "react"
import { useState } from "react"
import { bankingStore, useBankingStore } from "@/lib/banking-store"
import { useLiveMarket } from "@/hooks/use-live-market"
import { DashboardExportService } from "@/lib/dashboard-export"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Crown,
  Sliders,
  Globe2,
  ShieldAlert,
  Store,
  Coins,
  FileDown,
  MessageSquare,
  CheckCircle2,
  XCircle,
  Users,
  Activity,
} from "lucide-react"
import { useToast } from "@/hooks/use-toast"

export function FounderV4V10Controls() {
  const state = useBankingStore()
  const prefs = state.v3.preferencesV10
  const { toast } = useToast()
  const { market, telemetry, refreshTelemetry } = useLiveMarket()

  const [piRate, setPiRate] = useState(String(market?.piUsd || prefs.piUsdRate || 0))
  const [aiGreeting, setAiGreeting] = useState(prefs.aiBankerGreeting || "")
  const [bannerText, setBannerText] = useState(prefs.emergencyBroadcastBanner || "")

  const [rwaTitle, setRwaTitle] = useState("")
  const [rwaLocation, setRwaLocation] = useState("")
  const [rwaCategory, setRwaCategory] = useState("Renewable Energy")
  const [rwaYield, setRwaYield] = useState("10.8")
  const [rwaImage, setRwaImage] = useState("/images/metaverse-bank-lobby.jpg")

  const [airdropAmount, setAirdropAmount] = useState("100")
  const [killSwitchLoading, setKillSwitchLoading] = useState(false)

  const handleSaveGlobalControls = (e: React.FormEvent) => {
    e.preventDefault()
    const rateNum = Number.parseFloat(piRate) || market?.piUsd || 0
    bankingStore.updatePreferencesV10({
      piUsdRate: rateNum,
      aiBankerGreeting: aiGreeting,
      emergencyBroadcastBanner: bannerText,
    })
    toast({ title: "TEOS V11.3.1 Global Controls Updated", description: `Pi Rate = $${rateNum} · Settings persisted.` })
  }

  const handleToggleServerKillSwitch = async (enabled: boolean) => {
    setKillSwitchLoading(true)
    try {
      const res = await fetch("/api/founder/kill-switch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          enabled,
          reason: enabled ? "Maintenance activated from Founder God Mode" : "",
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || "Founder cookie verification required")
      bankingStore.updatePreferencesV10({ globalKillSwitch: enabled })
      await refreshTelemetry()
      toast({
        title: enabled ? "GLOBAL KILL SWITCH ACTIVATED (Server Enforced)" : "Kill Switch Deactivated",
        description: enabled ? "External withdrawals and maintenance lock enforced server-side." : "Normal operations resumed.",
        variant: enabled ? "destructive" : "default",
      })
    } catch (err: unknown) {
      toast({
        title: "Kill Switch Toggle Failed",
        description: err instanceof Error ? err.message : "Founder session error",
        variant: "destructive",
      })
    } finally {
      setKillSwitchLoading(false)
    }
  }

  const handleAddForeignRwa = (e: React.FormEvent) => {
    e.preventDefault()
    if (!rwaTitle.trim() || !rwaLocation.trim()) return
    const created = bankingStore.addForeignRwaAsset({
      title: rwaTitle.trim(),
      location: rwaLocation.trim(),
      category: rwaCategory,
      annualYieldPct: Number.parseFloat(rwaYield) || 10.5,
      imageUrl: rwaImage,
    })
    setRwaTitle("")
    setRwaLocation("")
    toast({ title: "Foreign RWA Listed", description: `${created.title} (${created.location}) is now live in /rwa.` })
  }

  const handleDownloadFullDb = () => {
    const rows = [
      { section: "RealTelemetry", key: "ActiveVisitors", value: telemetry?.activeVisitors ?? 0 },
      { section: "RealTelemetry", key: "RegisteredPioneers", value: telemetry?.realUserCount ?? 0 },
      { section: "RealTelemetry", key: "RealTvlPi", value: telemetry?.realTvlPi ?? 0 },
      { section: "RealTelemetry", key: "ServerKillSwitch", value: String(telemetry?.globalKillSwitch ?? false) },
      { section: "LiveOracle", key: "PiUsdPrice", value: market?.piUsd ?? "Unavailable" },
      { section: "RWA", key: "ForeignAssetsCount", value: state.rwaAssets.length },
      { section: "Shop", key: "ProductsCount", value: state.v3.shopProducts.length },
      { section: "Support", key: "OpenMessages", value: state.v3.supportMessages.length },
    ]
    DashboardExportService.exportToCSV(rows, `teos-real-database-${Date.now()}.csv`)
    toast({ title: "Real Telemetry Database CSV Downloaded" })
  }

  return (
    <Card className="border-accent/30">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <Crown className="w-5 h-5 text-amber-500" />
              Founder Ultimate Controls (TEOS V4–V11.3.1 Real God Mode)
            </CardTitle>
            <CardDescription>
              Real-Time Telemetry · Server Kill Switch · Foreign RWA Issuance · Merchants · Claims · Support Inbox
            </CardDescription>
          </div>
          <Button variant="outline" size="sm" className="min-h-10" onClick={handleDownloadFullDb}>
            <FileDown className="w-4 h-4 mr-1.5" />
            Download Real Telemetry CSV
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        {/* Live Server Telemetry Summary (ZERO fake static numbers) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="rounded-lg border p-3">
            <p className="text-muted-foreground flex items-center gap-1">
              <Users className="w-3.5 h-3.5 text-emerald-600" /> Active Visitors (5m)
            </p>
            <p className="text-xl font-bold tabular-nums mt-1">{telemetry?.activeVisitors ?? 0}</p>
          </div>
          <div className="rounded-lg border p-3">
            <p className="text-muted-foreground flex items-center gap-1">
              <Activity className="w-3.5 h-3.5 text-accent" /> Registered Pioneers
            </p>
            <p className="text-xl font-bold tabular-nums mt-1">{telemetry?.realUserCount ?? 0}</p>
          </div>
          <div className="rounded-lg border p-3">
            <p className="text-muted-foreground">Real Settled TVL</p>
            <p className="text-xl font-bold tabular-nums mt-1 text-emerald-600">
              {(telemetry?.realTvlPi ?? 0).toLocaleString()} π
            </p>
          </div>
          <div className="rounded-lg border p-3">
            <p className="text-muted-foreground">Live CoinGecko Pi/USD</p>
            <p className="text-xl font-bold tabular-nums mt-1">
              {market?.piUsd !== null && market?.piUsd !== undefined ? `$${market.piUsd.toFixed(4)}` : "Unavailable"}
            </p>
          </div>
        </div>

        <Tabs defaultValue="controls">
          <TabsList className="grid w-full grid-cols-2 sm:grid-cols-5 h-auto p-1">
            <TabsTrigger value="controls" className="text-xs py-2">
              <Sliders className="w-3.5 h-3.5 mr-1" />
              Rate &amp; Kill Switch
            </TabsTrigger>
            <TabsTrigger value="rwa" className="text-xs py-2">
              <Globe2 className="w-3.5 h-3.5 mr-1" />
              Add Foreign RWA
            </TabsTrigger>
            <TabsTrigger value="merchants" className="text-xs py-2">
              <Store className="w-3.5 h-3.5 mr-1" />
              Merchants ({prefs.founderMerchants.length})
            </TabsTrigger>
            <TabsTrigger value="claims" className="text-xs py-2">
              <ShieldAlert className="w-3.5 h-3.5 mr-1" />
              Claims ({state.v3.insuranceClaims.length})
            </TabsTrigger>
            <TabsTrigger value="support" className="text-xs py-2">
              <MessageSquare className="w-3.5 h-3.5 mr-1" />
              Airdrop &amp; Inbox ({state.v3.supportMessages.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="controls" className="mt-4">
            <form onSubmit={handleSaveGlobalControls} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-3">
                <div>
                  <Label className="text-xs">Fallback Pi / USD Reference ($)</Label>
                  <Input type="number" step="0.0001" min="0" value={piRate} onChange={(e) => setPiRate(e.target.value)} />
                </div>
                <div>
                  <Label className="text-xs">AI Banker Custom Greeting</Label>
                  <Input value={aiGreeting} onChange={(e) => setAiGreeting(e.target.value)} />
                </div>
                <div>
                  <Label className="text-xs">Emergency Broadcast Banner (leave empty to hide)</Label>
                  <Input
                    placeholder="Optional urgent alert banner across all user screens..."
                    value={bannerText}
                    onChange={(e) => setBannerText(e.target.value)}
                  />
                </div>
                <Button type="submit" className="min-h-10 bg-primary hover:bg-primary/90 text-primary-foreground">
                  Save Global Settings
                </Button>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between rounded-lg border p-3.5">
                  <div>
                    <p className="text-sm font-medium">Pause TEOS Exchange Swaps</p>
                    <p className="text-xs text-muted-foreground">Temporarily halt Pi ↔ Crypto swaps</p>
                  </div>
                  <Switch
                    checked={prefs.exchangePaused}
                    onCheckedChange={(v) => {
                      bankingStore.updatePreferencesV10({ exchangePaused: v })
                      toast({ title: v ? "TEOS Exchange Paused" : "TEOS Exchange Resumed" })
                    }}
                  />
                </div>

                <div className="flex items-center justify-between rounded-lg border border-destructive/40 bg-destructive/5 p-3.5">
                  <div>
                    <p className="text-sm font-bold text-destructive flex items-center gap-1.5">
                      Global Maintenance Kill Switch
                      {telemetry?.globalKillSwitch && <Badge variant="destructive">SERVER ACTIVE</Badge>}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Server-enforced lock blocking external withdrawals &amp; maintenance mode
                    </p>
                  </div>
                  <Switch
                    disabled={killSwitchLoading}
                    checked={Boolean(telemetry?.globalKillSwitch ?? prefs.globalKillSwitch)}
                    onCheckedChange={handleToggleServerKillSwitch}
                  />
                </div>
              </div>
            </form>
          </TabsContent>

          <TabsContent value="rwa" className="mt-4">
            <form onSubmit={handleAddForeignRwa} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 items-end">
              <div>
                <Label className="text-xs">Foreign Asset Title</Label>
                <Input placeholder="e.g., Zurich Treasury Gold Fund" value={rwaTitle} onChange={(e) => setRwaTitle(e.target.value)} required />
              </div>
              <div>
                <Label className="text-xs">Country / City (Non-Domestic)</Label>
                <Input placeholder="e.g., Zurich, Switzerland" value={rwaLocation} onChange={(e) => setRwaLocation(e.target.value)} required />
              </div>
              <div>
                <Label className="text-xs">Category</Label>
                <Input value={rwaCategory} onChange={(e) => setRwaCategory(e.target.value)} required />
              </div>
              <div>
                <Label className="text-xs">Target APY %</Label>
                <Input type="number" step="0.1" value={rwaYield} onChange={(e) => setRwaYield(e.target.value)} required />
              </div>
              <div>
                <Label className="text-xs">Photo URL</Label>
                <Input value={rwaImage} onChange={(e) => setRwaImage(e.target.value)} required />
              </div>
              <Button type="submit" className="min-h-10 bg-emerald-600 hover:bg-emerald-700 text-white">
                Publish Foreign RWA
              </Button>
            </form>
          </TabsContent>

          <TabsContent value="merchants" className="mt-4 space-y-2.5">
            {prefs.founderMerchants.map((m) => (
              <div key={m.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-xs">
                <div>
                  <p className="font-semibold text-sm">{m.name} ({m.handle})</p>
                  <p className="text-muted-foreground">Today&apos;s Sales: {m.todaySalesPi} π</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge className={m.approved ? "bg-emerald-600 text-white" : "bg-amber-500 text-white"}>
                    {m.approved ? "Approved" : "Pending Review"}
                  </Badge>
                  <Button size="sm" variant="outline" onClick={() => bankingStore.toggleMerchantApproval(m.id)}>
                    {m.approved ? "Suspend" : "Approve Merchant"}
                  </Button>
                </div>
              </div>
            ))}
          </TabsContent>

          <TabsContent value="claims" className="mt-4 space-y-2.5">
            {state.v3.insuranceClaims.length === 0 ? (
              <p className="text-xs text-muted-foreground py-4 text-center">No pending insurance claims submitted yet.</p>
            ) : (
              state.v3.insuranceClaims.map((clm) => (
                <div key={clm.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-xs">
                  <div>
                    <p className="font-semibold text-sm">{clm.policyName} · {clm.photoName}</p>
                    <p className="text-muted-foreground">{clm.description}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">{clm.status}</Badge>
                    {clm.status === "Pending Review" && (
                      <>
                        <Button size="sm" onClick={() => bankingStore.resolveInsuranceClaim(clm.id, "Approved")}>
                          <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Approve
                        </Button>
                        <Button size="sm" variant="destructive" onClick={() => bankingStore.resolveInsuranceClaim(clm.id, "Rejected")}>
                          <XCircle className="w-3.5 h-3.5 mr-1" /> Reject
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              ))
            )}
          </TabsContent>

          <TabsContent value="support" className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-5 rounded-lg border p-4 space-y-3">
              <p className="text-sm font-semibold flex items-center gap-1.5">
                <Coins className="w-4 h-4 text-amber-500" />
                Airdrop TEOS Coins to Pioneer Wallet
              </p>
              <div className="flex gap-2">
                <Input type="number" min="1" value={airdropAmount} onChange={(e) => setAirdropAmount(e.target.value)} />
                <Button
                  onClick={() => {
                    const amt = Number.parseInt(airdropAmount, 10) || 100
                    bankingStore.airdropTeosCoins(amt)
                    toast({ title: "TEOS Coin Airdrop Sent", description: `+${amt} TEOS credited to Pioneer IPO Wallet.` })
                  }}
                >
                  Send Airdrop
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Current User IPO Balance: <strong>{state.v3.ipoState.userTeosCoins.toLocaleString()} TEOS</strong>
              </p>
            </div>

            <div className="lg:col-span-7 space-y-2">
              {state.v3.supportMessages.length === 0 ? (
                <p className="text-xs text-muted-foreground border rounded-lg p-6 text-center">
                  No open messages in the Help Center Inbox.
                </p>
              ) : (
                state.v3.supportMessages.map((msg) => (
                  <div key={msg.id} className="rounded-lg border p-3 text-xs flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold">{msg.subject} · {msg.sender}</p>
                      <p className="text-muted-foreground">{msg.message}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={msg.status === "Resolved" ? "secondary" : "default"}>{msg.status}</Badge>
                      {msg.status === "Open" && (
                        <Button size="sm" variant="outline" onClick={() => bankingStore.resolveSupportMessage(msg.id)}>
                          Resolve
                        </Button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  )
}
