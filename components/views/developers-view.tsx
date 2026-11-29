"use client"

import { useState } from "react"
import Link from "next/link"
import { AppShell } from "@/components/app-shell"
import { bankingStore, useBankingStore } from "@/lib/banking-store"
import { useAuth } from "@/contexts/auth-context"
import { SiteFooter } from "@/components/site-footer"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Code2, Key, Play, FileJson, Zap, ArrowLeft, CheckCircle2 } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

export function DevelopersView() {
  const { isAuthenticated } = useAuth()
  const state = useBankingStore()
  const { toast } = useToast()

  const [appName, setAppName] = useState("")
  const [env, setEnv] = useState<"sandbox" | "mainnet">("sandbox")
  const [createdRawKey, setCreatedRawKey] = useState<string | null>(null)
  const [selectedEndpoint, setSelectedEndpoint] = useState<"/api/pi/rate" | "/api/pi/status" | "/api/pi/pay" | "/api/pi/swap">("/api/pi/rate")
  const [testResult, setTestResult] = useState<string>("")
  const [testing, setTesting] = useState(false)

  const handleGenerateKey = () => {
    if (!isAuthenticated) {
      toast({
        title: "Pi Login Required",
        description: "Login with Pi to generate API Key. Your API Key is tied to your Pi Username.",
        variant: "destructive",
      })
      return
    }
    const { key, rawSecret } = bankingStore.createDeveloperKey(appName || "Pi Commerce App", env)
    setCreatedRawKey(rawSecret)
    setAppName("")
    toast({ title: "API Key Provisioned", description: `${key.appName} (${key.environment}) ready — 10,000 free calls/mo.` })
  }

  const handleTestEndpoint = async () => {
    setTesting(true)
    try {
      const apiKey = createdRawKey || "teos_sbx_demo_key"
      let res: Response
      if (selectedEndpoint === "/api/pi/pay") {
        res = await fetch("/api/pi/pay", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-api-key": apiKey },
          body: JSON.stringify({ amountPi: 12.5, memo: "Merchant Checkout Test", merchantId: "merch_cairo_01" }),
        })
      } else if (selectedEndpoint === "/api/pi/swap") {
        res = await fetch("/api/pi/swap", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-api-key": apiKey },
          body: JSON.stringify({ from: "PI", to: "EGP", amount: 5 }),
        })
      } else {
        res = await fetch(selectedEndpoint, { headers: { "x-api-key": apiKey } })
      }
      const json = await res.json()
      setTestResult(JSON.stringify(json, null, 2))
    } catch (err: any) {
      setTestResult(JSON.stringify({ error: err?.message || "Request failed" }, null, 2))
    } finally {
      setTesting(false)
    }
  }

  const content = (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Code2 className="w-6 h-6 text-primary" />
            Pi Developer Portal &amp; Open Banking API
          </h1>
          <p className="text-sm text-muted-foreground">
            Free 10,000 API calls/month · ISO-20022 &amp; OpenAPI 3.1 compliant · Sandbox / Mainnet toggle
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/api/docs" target="_blank">
              <FileJson className="w-4 h-4 mr-1.5" />
              OpenAPI 3.1 JSON
            </Link>
          </Button>
          {!isAuthenticated && (
            <Button asChild size="sm">
              <Link href="/">
                <ArrowLeft className="w-4 h-4 mr-1.5" />
                Home
              </Link>
            </Button>
          )}
        </div>
      </div>

      {/* TEOS Pi Liquidity Pool Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs text-muted-foreground">Total Pi Locked</p>
            <p className="text-2xl font-bold tabular-nums mt-1">{state.liquidityPool.totalPiLocked.toLocaleString()} π</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs text-muted-foreground">Available Liquidity</p>
            <p className="text-2xl font-bold tabular-nums mt-1">{state.liquidityPool.availablePi.toLocaleString()} π</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs text-muted-foreground">Merchants Served</p>
            <p className="text-2xl font-bold tabular-nums mt-1">{state.liquidityPool.merchantsServed.toLocaleString()}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs text-muted-foreground">Settlements Today</p>
            <p className="text-2xl font-bold tabular-nums mt-1 text-emerald-600">{state.liquidityPool.settlementsToday.toLocaleString()}</p>
          </CardContent>
        </Card>
      </div>

      {/* API Key Generator + Live Sandbox Tester */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Key className="w-4 h-4 text-primary" />
              API Key Generator (10,000 Free Calls)
            </CardTitle>
            <CardDescription>
              Login with Pi to generate API Key. Your API Key is tied to your Pi Username.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {isAuthenticated ? (
              <>
                <div className="space-y-1.5">
                  <Label className="text-xs">App Name</Label>
                  <Input placeholder="e.g., Cairo Pi Store" value={appName} onChange={(e) => setAppName(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Environment</Label>
                  <Select value={env} onValueChange={(v) => setEnv(v as any)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="sandbox">Sandbox (Free Testing)</SelectItem>
                      <SelectItem value="mainnet">Mainnet (Production Bridge)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button onClick={handleGenerateKey} className="w-full">
                  Generate API Key
                </Button>
              </>
            ) : (
              <div className="rounded-lg border border-primary/25 bg-primary/5 p-4 space-y-3 text-xs">
                <p className="font-medium text-foreground">
                  Login with Pi to generate API Key. Your API Key is tied to your Pi Username.
                </p>
                <Button asChild className="w-full">
                  <Link href="/login">Login with Pi Wallet</Link>
                </Button>
              </div>
            )}

            {createdRawKey && (
              <div className="p-3 rounded-lg border bg-emerald-500/10 text-xs space-y-1">
                <p className="font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> New API Key (copy now):
                </p>
                <p className="font-mono break-all">{createdRawKey}</p>
              </div>
            )}

            <div className="space-y-2 pt-2">
              {state.developerKeys.map((k) => (
                <div key={k.id} className="p-2.5 border rounded-lg flex items-center justify-between text-xs">
                  <div>
                    <p className="font-semibold">{k.appName}</p>
                    <p className="font-mono text-muted-foreground">{k.keyMasked}</p>
                  </div>
                  <div className="text-right">
                    <Badge variant="outline" className="capitalize">
                      {k.environment}
                    </Badge>
                    <p className="text-[11px] text-muted-foreground mt-1">
                      {k.callsUsed}/{k.monthlyLimit} calls
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Zap className="w-4 h-4 text-primary" />
              Interactive API Sandbox Explorer
            </CardTitle>
            <CardDescription>Test live `/api/pi/*` endpoints with automatic rate-limit quota tracking</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <Select value={selectedEndpoint} onValueChange={(v) => setSelectedEndpoint(v as any)}>
                <SelectTrigger className="flex-1 min-w-[200px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="/api/pi/rate">GET /api/pi/rate — Live Pi Oracle Rates</SelectItem>
                  <SelectItem value="/api/pi/status">GET /api/pi/status — Gateway &amp; Liquidity Pool</SelectItem>
                  <SelectItem value="/api/pi/pay">POST /api/pi/pay — Merchant Pi Checkout</SelectItem>
                  <SelectItem value="/api/pi/swap">POST /api/pi/swap — Instant Pi Swap</SelectItem>
                </SelectContent>
              </Select>
              <Button onClick={handleTestEndpoint} disabled={testing}>
                <Play className="w-4 h-4 mr-1.5" />
                {testing ? "Calling..." : "Execute Call"}
              </Button>
            </div>

            <pre className="rounded-xl border bg-slate-950 text-slate-100 p-4 text-xs font-mono overflow-x-auto min-h-[240px]">
              {testResult || "// Click 'Execute Call' to test the live TEOS Pi Developer API endpoint"}
            </pre>
          </CardContent>
        </Card>
      </div>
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
