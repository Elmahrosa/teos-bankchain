"use client"

import { useCallback, useEffect, useState } from "react"
import { DashboardExportService } from "@/lib/dashboard-export"
import { TEOS_MINT, TEOS_SOLSCAN_URL, getSolscanAccountUrl } from "@/lib/teos-contract"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Coins, ExternalLink, FileDown, PauseCircle, PlayCircle, RefreshCw, ShieldAlert } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface FounderTeosData {
  config: {
    teosPerPi: number
    stakingApyPct: number
    earlyUnstakePenaltyPct: number
    ipoPaused: boolean
    updatedAt: string
    updatedBy: string
  }
  metadata: {
    decimals: number | null
    totalSupply: number | null
    available: boolean
  }
  soldTeos: number
  purchases: Array<{
    id: string
    piUsername: string
    piTxId: string
    solanaWallet: string
    piAmount: number
    teosAmount: number
    status: "pending_delivery" | "completed" | "failed_delivery" | "refunded"
    solanaTxHash: string | null
    explorerUrl: string | null
    error: string | null
    createdAt: string
  }>
  auditLog: Array<{ id: string; actor: string; action: string; details: string; createdAt: string }>
  killSwitchHistory: Array<{ paused: boolean; reason: string; actor: string; timestamp: string }>
  treasury: {
    teosTreasuryWallet: string | null
    piTreasuryWallet: string | null
    treasurySignerConfigured: boolean
    teosTreasuryBalance: number | null
    piTreasuryBalance: number | null
  }
}

export function FounderTeosPanel() {
  const { toast } = useToast()
  const [data, setData] = useState<FounderTeosData | null>(null)
  const [teosPerPiInput, setTeosPerPiInput] = useState("10")
  const [stakingApyInput, setStakingApyInput] = useState("20")
  const [saving, setSaving] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)

  const loadData = useCallback(async () => {
    try {
      const res = await fetch("/api/teos/founder", { cache: "no-store" })
      if (!res.ok) return
      const json = (await res.json()) as FounderTeosData
      setData(json)
      setTeosPerPiInput(String(json.config.teosPerPi))
      setStakingApyInput(String(json.config.stakingApyPct))
    } catch {
      // ignore
    }
  }, [])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const handleSaveConfig = async (patch: { teosPerPi?: number; stakingApyPct?: number; ipoPaused?: boolean }) => {
    setSaving(true)
    try {
      const res = await fetch("/api/teos/founder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "update_config", ...patch }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || "Update failed")
      toast({
        title: "Founder $TEOS Config Updated",
        description: `1 π = ${json.config.teosPerPi} TEOS · Staking APY = ${json.config.stakingApyPct}% · IPO ${json.config.ipoPaused ? "PAUSED" : "LIVE"}`,
      })
      await loadData()
    } catch (err: unknown) {
      toast({
        title: "Update Failed",
        description: err instanceof Error ? err.message : "Failed",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  const handleOrderAction = async (purchaseId: string, action: "retry_delivery" | "mark_refunded") => {
    setBusyId(purchaseId)
    try {
      const res = await fetch("/api/teos/founder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, purchaseId }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || "Action failed")
      toast({
        title: action === "retry_delivery" ? "Solana SPL Retry Succeeded" : "Order Marked Refunded",
        description: json.purchase?.solanaTxHash ? `Tx: ${json.purchase.solanaTxHash}` : "Updated in IPO ledger.",
      })
      await loadData()
    } catch (err: unknown) {
      toast({
        title: "Order Action Failed",
        description: err instanceof Error ? err.message : "Failed",
        variant: "destructive",
      })
    } finally {
      setBusyId(null)
    }
  }

  const handleExportCsv = () => {
    const rows = (data?.purchases || []).map((p) => ({
      id: p.id,
      piUsername: p.piUsername,
      piAmount: p.piAmount,
      teosAmount: p.teosAmount,
      solanaWallet: p.solanaWallet,
      piTxId: p.piTxId,
      solanaTxHash: p.solanaTxHash || "",
      status: p.status,
      createdAt: p.createdAt,
    }))
    DashboardExportService.exportToCSV(rows, `teos-real-ipo-purchases-${Date.now()}.csv`)
    toast({ title: "Real $TEOS IPO CSV Exported" })
  }

  const pendingOrFailed = (data?.purchases || []).filter(
    (p) => p.status === "failed_delivery" || p.status === "pending_delivery",
  )

  return (
    <Card className="border-amber-500/40 bg-gradient-to-br from-amber-500/5 via-background to-accent/5">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <Coins className="w-5 h-5 text-amber-500" />
              $TEOS Official Smartcontract God Mode
            </CardTitle>
            <CardDescription className="text-xs">
              Mint: {TEOS_MINT} ·{" "}
              <a href={TEOS_SOLSCAN_URL} target="_blank" rel="noopener noreferrer" className="underline">
                Solscan
              </a>
            </CardDescription>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" variant="outline" className="min-h-10" onClick={() => void loadData()}>
              <RefreshCw className="w-3.5 h-3.5 mr-1" /> Refresh On-Chain
            </Button>
            <Button type="button" size="sm" variant="outline" className="min-h-10" onClick={handleExportCsv}>
              <FileDown className="w-3.5 h-3.5 mr-1" /> Export Real IPO CSV
            </Button>
            <Button
              type="button"
              size="sm"
              variant={data?.config.ipoPaused ? "default" : "destructive"}
              className="min-h-10"
              disabled={saving}
              onClick={() => void handleSaveConfig({ ipoPaused: !data?.config.ipoPaused })}
            >
              {data?.config.ipoPaused ? (
                <>
                  <PlayCircle className="w-4 h-4 mr-1" /> Resume IPO
                </>
              ) : (
                <>
                  <PauseCircle className="w-4 h-4 mr-1" /> Pause IPO
                </>
              )}
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-5 text-xs">
        {/* KPI Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-lg border p-3 bg-background">
            <p className="text-muted-foreground">Real Total Sold ($TEOS)</p>
            <p className="text-xl font-bold tabular-nums mt-0.5">
              {(data?.soldTeos ?? 0).toLocaleString()} TEOS
            </p>
            <p className="text-[11px] text-muted-foreground">Completed + Verified Solana Tx</p>
          </div>
          <div className="rounded-lg border p-3 bg-background">
            <p className="text-muted-foreground">TEOS Treasury Balance</p>
            <p className="text-xl font-bold tabular-nums mt-0.5">
              {data?.treasury.teosTreasuryBalance !== null && data?.treasury.teosTreasuryBalance !== undefined
                ? `${data.treasury.teosTreasuryBalance.toLocaleString()} TEOS`
                : "Unavailable"}
            </p>
            {data?.treasury.teosTreasuryWallet && (
              <a
                href={getSolscanAccountUrl(data.treasury.teosTreasuryWallet)}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] underline inline-flex items-center gap-0.5"
              >
                Solscan <ExternalLink className="w-2.5 h-2.5" />
              </a>
            )}
          </div>
          <div className="rounded-lg border p-3 bg-background">
            <p className="text-muted-foreground">Pi Treasury Balance</p>
            <p className="text-xl font-bold tabular-nums mt-0.5">
              {data?.treasury.piTreasuryBalance !== null && data?.treasury.piTreasuryBalance !== undefined
                ? `${data.treasury.piTreasuryBalance.toLocaleString()} π`
                : "Unavailable"}
            </p>
            <p className="text-[11px] text-muted-foreground">Pi Mainnet Horizon</p>
          </div>
          <div className="rounded-lg border p-3 bg-background">
            <p className="text-muted-foreground">SPL Treasury Signer</p>
            <p className="text-sm font-bold mt-1">
              {data?.treasury.treasurySignerConfigured ? (
                <Badge className="bg-emerald-600 text-white">Key Configured (Server)</Badge>
              ) : (
                <Badge variant="destructive">TEOS_TREASURY_PRIVATE_KEY Missing</Badge>
              )}
            </p>
            <p className="text-[11px] text-muted-foreground mt-1">
              Decimals: {data?.metadata.decimals ?? "Unavailable"}
            </p>
          </div>
        </div>

        {/* Editable IPO Price + Staking APY */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end rounded-lg border p-3 bg-background">
          <div>
            <Label className="text-xs">IPO Price (TEOS per 1 π)</Label>
            <Input
              type="number"
              step="0.1"
              min="0.1"
              className="min-h-10 mt-1"
              value={teosPerPiInput}
              onChange={(e) => setTeosPerPiInput(e.target.value)}
            />
          </div>
          <div>
            <Label className="text-xs">Base Staking APY (%)</Label>
            <Input
              type="number"
              step="0.5"
              min="0"
              max="200"
              className="min-h-10 mt-1"
              value={stakingApyInput}
              onChange={(e) => setStakingApyInput(e.target.value)}
            />
          </div>
          <Button
            type="button"
            disabled={saving}
            className="min-h-10 bg-primary hover:bg-primary/90 text-primary-foreground"
            onClick={() =>
              void handleSaveConfig({
                teosPerPi: Number.parseFloat(teosPerPiInput) || 10,
                stakingApyPct: Number.parseFloat(stakingApyInput) || 20,
              })
            }
          >
            Save IPO Rate &amp; Staking APY (Logged)
          </Button>
        </div>

        {/* Pending / Failed SPL Deliveries Retry & Refund Queue */}
        <div className="space-y-2">
          <p className="font-semibold flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4 text-amber-600" />
            Pending / Failed Solana SPL Deliveries ({pendingOrFailed.length})
          </p>
          {pendingOrFailed.length === 0 ? (
            <p className="text-muted-foreground rounded-lg border border-dashed p-3 text-center">
              Zero pending or failed IPO deliveries.
            </p>
          ) : (
            pendingOrFailed.map((p) => (
              <div key={p.id} className="rounded-lg border p-3 flex flex-wrap items-center justify-between gap-2 bg-background">
                <div>
                  <p className="font-bold">
                    @{p.piUsername} · {p.piAmount} π -&gt; {p.teosAmount.toLocaleString()} TEOS
                  </p>
                  <p className="text-muted-foreground font-mono text-[11px]">
                    Wallet: {p.solanaWallet} · Pi Tx: {p.piTxId}
                  </p>
                  {p.error && <p className="text-destructive">{p.error}</p>}
                </div>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    size="sm"
                    disabled={busyId === p.id}
                    onClick={() => void handleOrderAction(p.id, "retry_delivery")}
                  >
                    Retry SPL Delivery
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={busyId === p.id}
                    onClick={() => void handleOrderAction(p.id, "mark_refunded")}
                  >
                    Mark Pi Refunded
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Audit + Kill Switch History */}
        {(data?.killSwitchHistory?.length || 0) > 0 && (
          <div className="space-y-1.5">
            <p className="font-semibold">Global Kill Switch Audit Log</p>
            {data!.killSwitchHistory.slice(0, 5).map((ev, idx) => (
              <div key={`${ev.timestamp}-${idx}`} className="rounded border p-2 flex flex-wrap justify-between gap-2 bg-background">
                <span>
                  <strong>{ev.paused ? "PAUSED" : "RESUMED"}</strong> by {ev.actor} — {ev.reason}
                </span>
                <span className="text-muted-foreground">{new Date(ev.timestamp).toLocaleString()}</span>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
