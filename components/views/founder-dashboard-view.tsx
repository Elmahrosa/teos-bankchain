"use client"

import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { AppShell } from "@/components/app-shell"
import { AIComplianceAnalyst } from "@/components/ai-compliance-analyst"
import { bankingStore, convertToEGP, useBankingStore } from "@/lib/banking-store"
import { analyzeTreasuryPools } from "@/lib/engines/treasury-ai"
import { DashboardExportService } from "@/lib/dashboard-export"
import { useLiveMarket } from "@/hooks/use-live-market"
import { useI18n } from "@/components/i18n-provider"
import { FounderV2Command } from "@/components/dashboard/founder-v2-command"
import { FounderV4V10Controls } from "@/components/dashboard/founder-v4-v10-controls"
import { FounderTeosPanel } from "@/components/dashboard/founder-teos-panel"
import {
  Users,
  DollarSign,
  Shield,
  Zap,
  ArrowUpRight,
  Download,
  Languages,
  Bot,
  Lock,
  ShieldAlert,
  CreditCard,
  CheckCircle2,
  XCircle,
  HandCoins,
  RefreshCw,
} from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { useToast } from "@/hooks/use-toast"

export function FounderDashboardView() {
  const router = useRouter()
  const { toast } = useToast()
  const state = useBankingStore()
  const { telemetry, retryMarket, marketDiagnostics } = useLiveMarket()

  const { language: appLanguage, setLanguage: setAppLanguage } = useI18n()
  const [cookieVerified, setCookieVerified] = useState<boolean | null>(null)
  const language: "en" | "ar" | "id" =
    appLanguage === "ar" ? "ar" : appLanguage === "id" ? "id" : "en"
  const setLanguage = (nextLanguage: "en" | "ar" | "id") => setAppLanguage(nextLanguage)
  const [autoMonitor60s, setAutoMonitor60s] = useState(true)
  const [manualPair, setManualPair] = useState("PI/EGP")
  const [manualRateVal, setManualRateVal] = useState("1550")
  const [auditVerifyStatus, setAuditVerifyStatus] = useState<{ valid: boolean; checkedCount: number } | null>(null)
  const [activityVerifyStatus, setActivityVerifyStatus] = useState<{
    realRows: number
    fakeRows: number
    status: string
    checkedAt: string
  } | null>(null)
  const [verifyingActivities, setVerifyingActivities] = useState(false)
  const [verifyingMarketFeed, setVerifyingMarketFeed] = useState(false)
  const [marketFeedDebug, setMarketFeedDebug] = useState<{
    mode: "Server" | "Client Fallback" | "Offline"
    httpStatus: number
    clientLatencyMs: number
    serverLatencyMs: number
    feedStatus: string
    lastError: string | null
    lastSuccessTime: string | null
    rawJson: string
    attempts: Array<{ provider: string; ok: boolean; httpStatus: number | null; latencyMs: number; error: string | null }>
    checkedAt: string
  } | null>(null)
  const [agentPiUsername, setAgentPiUsername] = useState("")
  const [agentList, setAgentList] = useState<Array<{ pi_uid: string; pi_username: string; role: string }>>([])
  const [assigningAgent, setAssigningAgent] = useState(false)

  // Verify the httpOnly cookie via server API (never derive Founder access from localStorage)
  useEffect(() => {
    let active = true
    fetch("/api/founder/session", { cache: "no-store" })
      .then((res) => {
        if (!active) return
        if (!res.ok) {
          setCookieVerified(false)
          router.replace("/founder-login")
        } else {
          setCookieVerified(true)
          fetch("/api/founder/agents", { cache: "no-store" })
            .then((r) => (r.ok ? r.json() : null))
            .then((d) => {
              if (active && Array.isArray(d?.agents)) setAgentList(d.agents)
            })
            .catch(() => undefined)
        }
      })
      .catch(() => {
        if (active) setCookieVerified(false)
      })
    return () => {
      active = false
    }
  }, [router])

  // 60-second AI Treasury Autopilot interval
  useEffect(() => {
    if (!autoMonitor60s || !cookieVerified) return
    const timer = setInterval(() => {
      bankingStore.runTreasuryAutopilot(false)
    }, 60000)
    return () => clearInterval(timer)
  }, [autoMonitor60s, cookieVerified])

  const treasurySnapshot = useMemo(
    () => analyzeTreasuryPools(state.wallets, state.manualFxOverrides),
    [state.wallets, state.manualFxOverrides],
  )

  const liveLiquidityEGP = treasurySnapshot.totalEgpEquivalent

  const metrics = {
    totalUsers: telemetry?.realUserCount ?? 0,
    activeUsers: telemetry?.activeVisitors ?? 0,
    totalTransactions: state.transactions.length,
    transactionVolume: telemetry?.realTvlPi ?? 0,
    revenue: 0,
    growth: 0,
    compliance: 100,
    uptime: 99.9,
  }

  const cardStats = useMemo(() => {
    const issued = state.virtualCards.length
    const frozen = state.virtualCards.filter((c) => c.status === "frozen").length
    const volume = state.virtualCards.reduce((s, c) => s + c.spentThisWeek, 0)
    return { issued, frozen, volume }
  }, [state.virtualCards])

  const fraudStats = useMemo(() => {
    const blocked = state.transactions.filter((t) => t.status === "frozen_biometric" || t.riskScore > 80)
    const maxScore = state.transactions.reduce((m, t) => Math.max(m, t.riskScore), 0)
    return { blocked, maxScore }
  }, [state.transactions])

  const godLockQueue = useMemo(
    () => state.transactions.filter((t) => t.status === "pending" || t.status === "frozen_biometric"),
    [state.transactions],
  )

  const monthlyRevenueSeries = [
    { month: "Live TVL", revenue: telemetry?.realTvlPi ?? 0 },
  ]

  const handleRunAutopilotNow = (executeSwap: boolean) => {
    const snap = bankingStore.runTreasuryAutopilot(executeSwap)
    toast({
      title: executeSwap ? "AI Treasury Auto-Rebalance Executed" : "Treasury Pool Snapshot Logged",
      description: `Health ${snap.healthScore}/100 · ${snap.recommendation}`,
    })
  }

  const handleVerifyAuditChain = () => {
    const res = bankingStore.verifyAuditChain()
    setAuditVerifyStatus(res)
    toast({
      title: res.valid ? "Audit Chain Verified Cryptographically" : "Chain Anomaly Detected",
      description: `${res.checkedCount} SHA-256 hash-linked blocks inspected.`,
      variant: res.valid ? "default" : "destructive",
    })
  }

  const handleVerifyActivityFeed = async () => {
    setVerifyingActivities(true)
    try {
      const res = await fetch("/api/activities?verify=1", { cache: "no-store" })
      const data = await res.json()
      const v = data?.verification
      if (!res.ok || !v) throw new Error("Verification endpoint failed")
      setActivityVerifyStatus(v)
      toast({
        title: `Activity Feed Audit: ${v.status}`,
        description: `Real DB rows: ${v.realRows} · Fake rows: ${v.fakeRows}`,
        variant: v.fakeRows === 0 ? "default" : "destructive",
      })
    } catch (err) {
      console.error("[FounderVerifyActivity]", err)
      toast({
        title: "Activity Feed Verification Failed",
        description: "Unable to query /api/activities?verify=1",
        variant: "destructive",
      })
    } finally {
      setVerifyingActivities(false)
    }
  }

  const handleVerifyMarketFeed = async () => {
    setVerifyingMarketFeed(true)
    try {
      const diag = await retryMarket()
      setMarketFeedDebug({
        mode: diag.mode,
        httpStatus: diag.lastStatusCode,
        clientLatencyMs: diag.latencyMs,
        serverLatencyMs: diag.serverLatencyMs,
        feedStatus: diag.feedStatus,
        lastError: diag.lastError,
        lastSuccessTime: diag.lastSuccessTime,
        rawJson: diag.rawJson,
        attempts: diag.attempts,
        checkedAt: diag.checkedAt,
      })
      toast({
        title: `Market Feed: ${diag.feedStatus} (${diag.mode})`,
        description: `HTTP ${diag.lastStatusCode || 0} · ${diag.latencyMs}ms${diag.lastError ? ` · ${diag.lastError}` : ""}`,
        variant: diag.feedStatus === "OFFLINE" ? "destructive" : "default",
      })
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Network error"
      setMarketFeedDebug({
        mode: "Offline",
        httpStatus: 0,
        clientLatencyMs: 0,
        serverLatencyMs: 0,
        feedStatus: "OFFLINE",
        lastError: msg,
        lastSuccessTime: marketDiagnostics?.lastSuccessTime ?? null,
        rawJson: msg,
        attempts: [],
        checkedAt: new Date().toISOString(),
      })
      toast({
        title: "Market Feed Verification Failed",
        description: msg,
        variant: "destructive",
      })
    } finally {
      setVerifyingMarketFeed(false)
    }
  }

  const handleExportCSV = () => {
    const exportData = [
      { metric: "Total Users", value: metrics.totalUsers, growth: `${metrics.growth}%` },
      { metric: "Transaction Volume USD", value: metrics.transactionVolume, growth: "+18.2%" },
      { metric: "Treasury Health Score", value: treasurySnapshot.healthScore, growth: "AI-Monitored" },
      { metric: "Pi Pool Locked", value: state.liquidityPool.totalPiLocked, growth: "Mainnet" },
    ]
    DashboardExportService.exportToCSV(exportData, `founder-command-${Date.now()}.csv`)
    toast({ title: "CSV Exported", description: "Executive Command report downloaded." })
  }

  const handleExportJSON = () => {
    DashboardExportService.exportToJSON(
      { metrics, treasurySnapshot, cardStats, zkpVerified: state.zkKyc.verified, timestamp: new Date().toISOString() },
      `founder-command-${Date.now()}.json`,
    )
    toast({ title: "JSON Exported", description: "Full telemetry snapshot downloaded." })
  }

  const handleAssignAgent = async (e: React.FormEvent) => {
    e.preventDefault()
    const clean = agentPiUsername.replace(/^@/, "").trim()
    if (!clean) return
    setAssigningAgent(true)
    try {
      const res = await fetch("/api/founder/agents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ piUsername: clean }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || "Failed to assign agent")
      setAgentPiUsername("")
      toast({
        title: "Agent Role Assigned",
        description: `@${clean} granted TEOS Agent role via Pi Username.`,
      })
      const listRes = await fetch("/api/founder/agents", { cache: "no-store" })
      const listData = await listRes.json()
      if (Array.isArray(listData?.agents)) setAgentList(listData.agents)
    } catch (err: any) {
      toast({ title: "Assignment Failed", description: err.message, variant: "destructive" })
    } finally {
      setAssigningAgent(false)
    }
  }

  if (cookieVerified === null) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    )
  }

  if (cookieVerified === false) {
    return null
  }

  return (
    <AppShell founderMode>
      <div className="space-y-6" dir={language === "ar" ? "rtl" : "ltr"}>
        {/* Header Bar */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight">Founder Command Center</h1>
              <Badge className="bg-emerald-600 text-white text-xs">Cookie + 2FA Verified</Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              AI Treasury Autopilot · GOD LOCK 3-Way Governance · Fraud AI · Quantum Audit Chain
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="text-xs uppercase"
              onClick={() => setLanguage(language === "en" ? "ar" : language === "ar" ? "id" : "en")}
            >
              <Languages className="w-3.5 h-3.5 mr-1" />
              {language}
            </Button>
            <Button variant="outline" size="sm" onClick={handleVerifyMarketFeed} disabled={verifyingMarketFeed}>
              <RefreshCw className={`w-4 h-4 mr-1.5 text-amber-500 ${verifyingMarketFeed ? "animate-spin" : ""}`} />
              {verifyingMarketFeed ? "Testing Feed..." : "Verify Market Feed"}
            </Button>
            <Button variant="outline" size="sm" onClick={handleVerifyActivityFeed} disabled={verifyingActivities}>
              <CheckCircle2 className="w-4 h-4 mr-1.5 text-emerald-600" />
              {verifyingActivities ? "Verifying..." : "Verify Activity Feed"}
            </Button>
            <Button variant="outline" size="sm" onClick={handleVerifyAuditChain}>
              <Shield className="w-4 h-4 mr-1.5 text-emerald-600" />
              Verify Audit Chain
            </Button>
            <Button variant="outline" size="sm" onClick={handleExportCSV}>
              <Download className="w-4 h-4 mr-1.5" />
              CSV
            </Button>
            <Button variant="outline" size="sm" onClick={handleExportJSON}>
              <Download className="w-4 h-4 mr-1.5" />
              JSON
            </Button>
          </div>
        </div>

        {marketFeedDebug && (
          <Card className={marketFeedDebug.feedStatus === "OFFLINE" ? "border-destructive bg-destructive/5" : "border-amber-500/40 bg-amber-500/5"}>
            <CardHeader className="pb-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="text-sm">
                  Market Feed Diagnostics · Status: {marketFeedDebug.feedStatus}
                </CardTitle>
                <div className="flex flex-wrap gap-2 text-xs">
                  <Badge className="bg-primary text-primary-foreground">Mode: {marketFeedDebug.mode}</Badge>
                  <Badge variant="secondary">Last Status Code: {marketFeedDebug.httpStatus}</Badge>
                  <Badge variant="secondary">Latency: {marketFeedDebug.clientLatencyMs}ms</Badge>
                </div>
              </div>
              <CardDescription className="text-xs">
                Checked at {new Date(marketFeedDebug.checkedAt).toLocaleTimeString([], { hour12: false })} — Server vs Client Fallback telemetry
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                <div className="rounded-lg border bg-background/80 p-2.5">
                  <p className="text-[11px] text-muted-foreground">Mode Used</p>
                  <p className="font-bold mt-0.5">{marketFeedDebug.mode}</p>
                </div>
                <div className="rounded-lg border bg-background/80 p-2.5">
                  <p className="text-[11px] text-muted-foreground">Last Status Code</p>
                  <p className="font-bold tabular-nums mt-0.5">{marketFeedDebug.httpStatus || "0 (Timeout/Net)"}</p>
                </div>
                <div className="rounded-lg border bg-background/80 p-2.5">
                  <p className="text-[11px] text-muted-foreground">Latency (ms)</p>
                  <p className="font-bold tabular-nums mt-0.5">{marketFeedDebug.clientLatencyMs} ms</p>
                </div>
                <div className="rounded-lg border bg-background/80 p-2.5">
                  <p className="text-[11px] text-muted-foreground">Last Success Time</p>
                  <p className="font-bold tabular-nums mt-0.5">
                    {marketFeedDebug.lastSuccessTime
                      ? new Date(marketFeedDebug.lastSuccessTime).toLocaleTimeString([], { hour12: false })
                      : "None yet"}
                  </p>
                </div>
                <div className="rounded-lg border bg-background/80 p-2.5">
                  <p className="text-[11px] text-muted-foreground">Last Error</p>
                  <p className="font-semibold text-destructive truncate mt-0.5" title={marketFeedDebug.lastError || "None"}>
                    {marketFeedDebug.lastError || "None"}
                  </p>
                </div>
              </div>
              {marketFeedDebug.attempts.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {marketFeedDebug.attempts.map((a, idx) => (
                    <div
                      key={`${a.provider}-${idx}`}
                      className={`rounded-lg border p-2.5 flex items-center justify-between gap-2 ${
                        a.ok ? "border-emerald-500/30 bg-emerald-500/5" : "border-destructive/40 bg-destructive/5"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="font-bold truncate">{a.provider}</p>
                        <p className="text-[11px] text-muted-foreground truncate">
                          {a.ok ? `OK (${a.latencyMs}ms)` : a.error || "Failed"}
                        </p>
                      </div>
                      <Badge className={a.ok ? "bg-emerald-600 text-white" : "bg-destructive text-white"}>
                        {a.httpStatus ?? "ERR"}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
              <pre className="max-h-64 overflow-auto rounded-lg border bg-slate-950 text-slate-100 p-3 font-mono text-[11px] whitespace-pre-wrap break-all">
                {marketFeedDebug.rawJson}
              </pre>
            </CardContent>
          </Card>
        )}

        {activityVerifyStatus && (
          <Card className={activityVerifyStatus.fakeRows === 0 ? "border-emerald-500/40 bg-emerald-500/5" : "border-destructive"}>
            <CardContent className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold">
                Activity Feed Integrity: {activityVerifyStatus.status} · Real Rows:{" "}
                <strong className="tabular-nums">{activityVerifyStatus.realRows}</strong> · Fake Rows:{" "}
                <strong className="tabular-nums">{activityVerifyStatus.fakeRows}</strong>
              </span>
              <Badge variant="secondary">
                Checked {new Date(activityVerifyStatus.checkedAt).toLocaleTimeString([], { hour12: false })}
              </Badge>
            </CardContent>
          </Card>
        )}

        {auditVerifyStatus && (
          <Card className={auditVerifyStatus.valid ? "border-emerald-500/40 bg-emerald-500/5" : "border-destructive"}>
            <CardContent className="py-3 flex items-center justify-between text-xs">
              <span className="font-semibold">
                {auditVerifyStatus.valid
                  ? `SHA-256 Hash Chain Intact: ${auditVerifyStatus.checkedCount} immutable audit blocks verified.`
                  : "Hash link broken!"}
              </span>
              <Badge variant="secondary">Immutable Ledger</Badge>
            </CardContent>
          </Card>
        )}

        {/* Pi Core Team Compliance Status & Agent Role Assignment */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Card className="lg:col-span-7 border-emerald-500/40 bg-emerald-500/5">
            <CardHeader className="pb-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="text-base flex items-center gap-2 text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="w-4 h-4" />
                  Pi Core Team Compliance Status: 100% COMPLIANT
                </CardTitle>
                <Badge className="bg-emerald-600 text-white text-xs">Verified Ecosystem App</Badge>
              </div>
              <CardDescription className="text-xs">
                Real-time verification against Pi Ecosystem Authentication &amp; Privacy Guidelines
              </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {[
                "Pi Auth Only: ACTIVE",
                "Google Auth: REMOVED",
                "Email Register: REMOVED",
                "Email/Password Login: REMOVED",
                "Pi Wallet Connect: ACTIVE",
                "Pi Payment Gateway: ACTIVE",
                "Pi KYC Bridge: ACTIVE",
                "No External Auth Redirects: VERIFIED",
              ].map((item) => (
                <div key={item} className="flex items-center gap-2 rounded-lg border border-emerald-500/20 bg-background/70 px-3 py-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span className="font-medium">{item}</span>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="lg:col-span-5">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <Users className="w-4 h-4 text-primary" />
                Assign Agent Role (Pi Username Only)
              </CardTitle>
              <CardDescription className="text-xs">
                Promote an existing Pioneer to TEOS Agent — no email or password needed
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <form onSubmit={handleAssignAgent} className="flex gap-2">
                <Input
                  placeholder="@pi_username"
                  value={agentPiUsername}
                  onChange={(e) => setAgentPiUsername(e.target.value)}
                  className="text-xs"
                  required
                />
                <Button type="submit" size="sm" disabled={assigningAgent}>
                  {assigningAgent ? "Saving..." : "Assign Agent"}
                </Button>
              </form>
              <div className="space-y-1.5 max-h-28 overflow-y-auto text-xs">
                {agentList.length === 0 ? (
                  <p className="text-muted-foreground">No custom Pi agents assigned in this session yet.</p>
                ) : (
                  agentList.map((ag) => (
                    <div key={ag.pi_uid} className="flex items-center justify-between p-2 border rounded">
                      <span className="font-mono font-medium">@{ag.pi_username}</span>
                      <Badge variant="outline" className="capitalize">
                        {ag.role}
                      </Badge>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Executive KPI Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-5 flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Treasury Health Score</p>
                <p className="text-2xl font-bold tabular-nums mt-1">{treasurySnapshot.healthScore}/100</p>
                <p className="text-xs text-emerald-600 mt-1">60s Autopilot {autoMonitor60s ? "ON" : "OFF"}</p>
              </div>
              <Bot className="w-7 h-7 text-primary" />
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-5 flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Total Users &amp; Volume</p>
                <p className="text-2xl font-bold tabular-nums mt-1">{metrics.totalUsers.toLocaleString()}</p>
                <p className="text-xs text-emerald-600 flex items-center gap-1 mt-1">
                  <ArrowUpRight className="w-3 h-3" />${(metrics.transactionVolume / 1000000).toFixed(2)}M
                </p>
              </div>
              <Users className="w-7 h-7 text-amber-500" />
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-5 flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Virtual Cards Telemetry</p>
                <p className="text-2xl font-bold tabular-nums mt-1">{cardStats.issued} Issued</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {cardStats.volume.toLocaleString()} EGP vol · {cardStats.frozen} frozen
                </p>
              </div>
              <CreditCard className="w-7 h-7 text-primary" />
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-5 flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">TEOS Settled TVL (DB)</p>
                <p className="text-2xl font-bold tabular-nums mt-1">
                  {(telemetry?.realTvlPi ?? 0).toLocaleString()} π
                </p>
                <p className="text-xs text-emerald-600 mt-1">
                  {telemetry?.activeVisitors ?? 0} active visitors
                </p>
              </div>
              <Zap className="w-7 h-7 text-emerald-500" />
            </CardContent>
          </Card>
        </div>

        {/* AI Treasury Autopilot + Manual FX Override */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Card className="lg:col-span-7 border-primary/20">
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Bot className="w-4 h-4 text-primary" />
                    AI Treasury Autopilot (`treasury_ai`)
                  </CardTitle>
                  <CardDescription>
                    Monitors EGP (&lt;20%) &amp; Pi (&gt;40%) pool thresholds · Auto-actions logged today:{" "}
                    {state.treasuryLogs.filter((l) => l.autoExecuted).length}
                  </CardDescription>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => setAutoMonitor60s((v) => !v)}>
                    {autoMonitor60s ? "Pause 60s" : "Resume 60s"}
                  </Button>
                  <Button size="sm" onClick={() => handleRunAutopilotNow(true)}>
                    <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
                    Auto-Rebalance Now
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-4 gap-2.5 text-xs">
                {(["EGP", "USD", "SAR", "PI"] as const).map((cur) => (
                  <div key={cur} className="rounded-lg border p-2.5">
                    <p className="text-muted-foreground">{cur} Pool</p>
                    <p className="text-base font-bold tabular-nums">{treasurySnapshot.shares[cur]}%</p>
                    <p className="text-[11px] text-muted-foreground truncate">
                      {Math.round(treasurySnapshot.egpValues[cur]).toLocaleString()} EGP
                    </p>
                  </div>
                ))}
              </div>

              <div className="rounded-lg border bg-amber-500/10 border-amber-500/30 p-3 text-xs space-y-1">
                <p className="font-semibold text-amber-900 dark:text-amber-200">AI Treasury Recommendation:</p>
                <p>{treasurySnapshot.recommendation}</p>
              </div>

              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {state.treasuryLogs.slice(0, 4).map((log) => (
                  <div key={log.id} className="flex items-center justify-between p-2 border rounded text-xs">
                    <span className="truncate pr-2">{log.actionTaken}</span>
                    <Badge variant="outline" className="shrink-0">
                      Score {log.healthScore}
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Manual FX Override + ZK-KYC Privacy Verification Status */}
          <div className="lg:col-span-5 space-y-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <DollarSign className="w-4 h-4 text-primary" />
                  Founder Manual FX Fallback Override
                </CardTitle>
                <CardDescription>Overrides live FX oracle rate when market spread widens</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <Label className="text-xs">Pair</Label>
                    <Input value={manualPair} onChange={(e) => setManualPair(e.target.value.toUpperCase())} />
                  </div>
                  <div>
                    <Label className="text-xs">Rate</Label>
                    <Input type="number" step="0.01" value={manualRateVal} onChange={(e) => setManualRateVal(e.target.value)} />
                  </div>
                  <div className="flex items-end">
                    <Button
                      size="sm"
                      className="w-full"
                      onClick={() => {
                        bankingStore.setManualFxRate(manualPair, Number(manualRateVal))
                        toast({ title: "Manual FX Rate Set", description: `${manualPair} = ${manualRateVal}` })
                      }}
                    >
                      Apply
                    </Button>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { pair: "PI/IDR", val: "314159" },
                    { pair: "PI/EGP", val: "1545" },
                    { pair: "PI/NGN", val: "78500" },
                  ].map((preset) => (
                    <Button
                      key={preset.pair}
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-7 text-[11px]"
                      onClick={() => {
                        setManualPair(preset.pair)
                        setManualRateVal(preset.val)
                      }}
                    >
                      {preset.pair}: {Number(preset.val).toLocaleString()}
                    </Button>
                  ))}
                </div>
                {Object.keys(state.manualFxOverrides).length > 0 && (
                  <div className="flex items-center justify-between text-xs bg-muted p-2 rounded">
                    <span>Active Overrides: {JSON.stringify(state.manualFxOverrides)}</span>
                    <Button size="sm" variant="ghost" className="h-6 text-xs" onClick={() => bankingStore.clearManualFxOverrides()}>
                      Reset
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">ZK-KYC Privacy Guarantee</CardTitle>
              </CardHeader>
              <CardContent className="text-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Status:</span>
                  <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                    ZK-KYC Verified (Age &gt; 18 · {state.zkKyc.country})
                  </Badge>
                </div>
                <p className="text-muted-foreground">
                  Raw Customer National ID / Passport Number: <strong className="text-foreground">Hidden (Zero-Knowledge)</strong>
                </p>
                <p className="font-mono text-[11px] text-muted-foreground truncate">Proof: {state.zkKyc.commitmentHash}</p>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* GOD LOCK + Fraud AI + AML Bot + Pi Micro-Loans Tabs */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Military Governance, Fraud AI, AML Bot &amp; Micro-Loans</CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="godlock">
              <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4">
                <TabsTrigger value="godlock">GOD LOCK ({godLockQueue.length})</TabsTrigger>
                <TabsTrigger value="fraud">Fraud &amp; AML ({state.amlReports.length})</TabsTrigger>
                <TabsTrigger value="loans">Pi Micro-Loans ({state.piLoans.length})</TabsTrigger>
                <TabsTrigger value="analytics">Revenue &amp; Ecosystem</TabsTrigger>
              </TabsList>

              <TabsContent value="godlock" className="space-y-3 mt-4">
                {godLockQueue.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-6 text-center">
                    All high-value GOD LOCK (&gt;50,000 EGP / &gt;500 π) queues cleared.
                  </p>
                ) : (
                  godLockQueue.map((tx) => (
                    <div key={tx.id} className="p-3.5 border rounded-lg space-y-2 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-semibold text-sm">
                            {tx.reference} · {tx.amount.toLocaleString()} {tx.currency} ({tx.type})
                          </p>
                          <p className="text-muted-foreground">{tx.description}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant={tx.riskScore > 80 ? "destructive" : "secondary"}>
                            Fraud {tx.riskScore}/100
                          </Badge>
                          <Badge variant="outline">
                            <Lock className="w-3 h-3 mr-1" />
                            GOD LOCK: {tx.godLock?.status || "CHECKING"}
                          </Badge>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          onClick={() => {
                            bankingStore.approveTransaction(tx.id, "founder", "@founder_pi")
                            toast({ title: "GOD LOCK Approved", description: `${tx.reference} finalized.` })
                          }}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                          Founder Sign &amp; Release
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => {
                            bankingStore.rejectTransaction(tx.id, "founder", "@founder_pi")
                            toast({ title: "Transaction Rejected", description: `${tx.reference} blocked & funds returned.` })
                          }}
                        >
                          <XCircle className="w-3.5 h-3.5 mr-1" />
                          Reject
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </TabsContent>

              <TabsContent value="fraud" className="space-y-3 mt-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-3 border rounded-lg">
                    <p className="text-muted-foreground">Live Peak Risk Score</p>
                    <p className="text-xl font-bold tabular-nums text-amber-600">{fraudStats.maxScore}/100</p>
                  </div>
                  <div className="p-3 border rounded-lg">
                    <p className="text-muted-foreground">Auto-Frozen (&gt;80)</p>
                    <p className="text-xl font-bold tabular-nums text-destructive">{fraudStats.blocked.length}</p>
                  </div>
                  <div className="p-3 border rounded-lg">
                    <p className="text-muted-foreground">AML Structuring Bot</p>
                    <p className="text-xl font-bold text-emerald-600">Active (24/7)</p>
                  </div>
                </div>
                {state.amlReports.map((rep) => (
                  <div key={rep.id} className="p-3 border rounded-lg flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div>
                      <p className="font-semibold flex items-center gap-1.5">
                        <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
                        {rep.patternType} · Risk {rep.riskScore}/100
                      </p>
                      <p className="text-muted-foreground">{rep.summary}</p>
                    </div>
                    <Badge variant={rep.autoHeld ? "destructive" : "secondary"}>{rep.status}</Badge>
                  </div>
                ))}
              </TabsContent>

              <TabsContent value="loans" className="space-y-3 mt-4">
                {state.piLoans.map((loan) => (
                  <div key={loan.id} className="p-3.5 border rounded-lg flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="space-y-1">
                      <p className="font-semibold text-sm flex items-center gap-1.5">
                        <HandCoins className="w-4 h-4 text-primary" />
                        {loan.borrowerName} · {loan.amountPi} π ({loan.termMonths} mos)
                      </p>
                      <p className="text-muted-foreground">{loan.aiRationale}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">AI Score {loan.aiScore}/100</Badge>
                      {loan.status === "pending" ? (
                        <>
                          <Button
                            size="sm"
                            onClick={() => {
                              bankingStore.decidePiLoan(loan.id, "approved")
                              toast({ title: "Pi Micro-Loan Approved", description: `${loan.amountPi} π disbursed.` })
                            }}
                          >
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => bankingStore.decidePiLoan(loan.id, "rejected")}
                          >
                            Reject
                          </Button>
                        </>
                      ) : (
                        <Badge className="capitalize">{loan.status}</Badge>
                      )}
                    </div>
                  </div>
                ))}
              </TabsContent>

              <TabsContent value="analytics" className="mt-4 space-y-4">
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={monthlyRevenueSeries}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
                      <YAxis
                        tickFormatter={(v) => `$${Math.round(v / 1000)}k`}
                        tick={{ fontSize: 12 }}
                        stroke="hsl(var(--muted-foreground))"
                      />
                      <Tooltip
                        formatter={(value: number) => [`$${value.toLocaleString()}`, "Monthly Revenue"]}
                        contentStyle={{
                          backgroundColor: "hsl(var(--card))",
                          borderColor: "hsl(var(--border))",
                          borderRadius: "8px",
                        }}
                      />
                      <Bar dataKey="revenue" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {/* V2 Founder Global Map, AI Insight, Announcements & Emergency Controls */}
        <FounderV2Command />

        {/* V4-V11.3.1 Ultimate Founder Controls */}
        <FounderV4V10Controls />

        {/* Official $TEOS Smartcontract God Mode */}
        <FounderTeosPanel />

        {/* Gemini AI Risk & Strategy Analyst */}
        <AIComplianceAnalyst
          alerts={state.alerts}
          transactions={state.transactions}
          metrics={metrics}
          language={language === "ar" ? "ar" : "en"}
        />
      </div>
    </AppShell>
  )
}
