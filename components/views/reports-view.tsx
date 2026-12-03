"use client"

import { useState } from "react"
import { TeosPageShell } from "@/components/teos-page-shell"
import { useAuth } from "@/contexts/auth-context"
import { useBankingStore } from "@/lib/banking-store"
import { useLiveMarket } from "@/hooks/use-live-market"
import { DashboardExportService } from "@/lib/dashboard-export"
import { downloadMonthlyFinancialPdf } from "@/lib/pdf-export"
import { FinancialDisclaimer } from "@/components/financial-disclaimer"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { FileText, Download, ShieldCheck } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

export function ReportsView() {
  const { user, isDemoMode } = useAuth()
  const state = useBankingStore()
  const { toast } = useToast()
  const { market, explorer } = useLiveMarket()
  const [month, setMonth] = useState("2026-12")

  const piBal = isDemoMode ? state.wallets.find((w) => w.currency === "PI")?.balance ?? 0 : explorer.balancePi ?? 0
  const rwaCount = isDemoMode ? state.rwaAssets.reduce((s, a) => s + a.userTokensOwned, 0) : 0
  const stakedPi = isDemoMode
    ? state.v3.stakingPositions.filter((s) => s.status === "active").reduce((s, p) => s + p.amountPi, 0)
    : 0

  const ledgerRows = isDemoMode
    ? state.transactions.map((t) => ({
        date: t.createdAt,
        type: t.type,
        amount: t.amount,
        currency: t.currency,
        counterparty: t.counterparty || "",
        status: t.status,
        reference: t.reference,
      }))
    : explorer.transactions.map((tx) => ({
        date: tx.createdAt,
        type: "on-chain",
        amount: 0,
        currency: "PI",
        counterparty: tx.sourceAccount.slice(0, 12),
        status: tx.successful ? "confirmed" : "failed",
        reference: tx.hash.slice(0, 16),
      }))

  const handleDownloadPdf = () => {
    downloadMonthlyFinancialPdf({
      username: user?.piUsername || "demo_user",
      walletAddress: user?.piWalletAddress,
      isDemoMode,
      piBalance: piBal,
      piUsdPrice: market?.piUsd ?? null,
      transactions: ledgerRows,
    })
    toast({ title: "PDF Statement Generated", description: "Official TEOS PDF financial statement downloaded." })
  }

  const handleExportCsv = () => {
    DashboardExportService.exportToCSV(ledgerRows, `teos-statement-${month}.csv`)
    toast({ title: "CSV Statement Downloaded", description: `teos-statement-${month}.csv` })
  }

  const handleExportTaxJson = () => {
    DashboardExportService.exportToJSON(
      {
        statementPeriod: month,
        mode: isDemoMode ? "DEMO_NOT_REAL_MONEY" : "REAL_PI_WALLET",
        piScore: state.v3.piScore.score,
        piWalletBalance: piBal,
        livePiUsdRate: market?.piUsd ?? null,
        foreignRwaTokensOwned: rwaCount,
        activeStakingPi: stakedPi,
        goldGrams: isDemoMode ? state.v3.goldVault.gramsOwned : 0,
      },
      `teos-tax-report-${month}.json`,
    )
    toast({ title: "Annual Tax Summary Downloaded" })
  }

  return (
    <TeosPageShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
                <FileText className="w-6 h-6 text-accent" />
                TEOS Financial Statements &amp; Tax Reports
              </h1>
              {isDemoMode ? (
                <Badge className="bg-amber-400 text-[#0B1A3A] font-bold">DEMO - NOT REAL MONEY</Badge>
              ) : (
                <Badge className="bg-emerald-600 text-white">Real Horizon Ledger</Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              Generate real jsPDF statements, CSV ledgers, and tax summaries tied to your live Pi Wallet.
            </p>
          </div>
          <Select value={month} onValueChange={setMonth}>
            <SelectTrigger className="w-40 min-h-12">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="2026-12">December 2026</SelectItem>
              <SelectItem value="2026-11">November 2026</SelectItem>
              <SelectItem value="2026-10">October 2026</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Monthly Statement ({month})</CardTitle>
              <CardDescription className="text-xs">Official account balance &amp; flows summary</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <p>Cash Pi: <strong>{piBal.toLocaleString()} π</strong></p>
              <p>Live Pi Price: <strong>{market?.piUsd !== null && market?.piUsd !== undefined ? `$${market.piUsd.toFixed(4)}` : "Unavailable"}</strong></p>
              <p>Transactions: <strong>{ledgerRows.length}</strong></p>
              <div className="grid grid-cols-2 gap-2">
                <Button className="min-h-12 bg-primary text-primary-foreground" onClick={handleDownloadPdf}>
                  <Download className="w-4 h-4 mr-1.5" /> PDF
                </Button>
                <Button variant="outline" className="min-h-12" onClick={handleExportCsv}>
                  <Download className="w-4 h-4 mr-1.5" /> CSV
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Annual Tax Summary</CardTitle>
              <CardDescription className="text-xs">Capital gains, staking &amp; RWA declaration</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <p>Foreign RWA Tokens: <strong>{rwaCount} tokens</strong></p>
              <p>Active Staked Pi: <strong>{stakedPi} π</strong></p>
              <p>Gold Holdings: <strong>{isDemoMode ? state.v3.goldVault.gramsOwned : 0}g 24K</strong></p>
              <Button variant="outline" className="w-full min-h-12" onClick={handleExportTaxJson}>
                <Download className="w-4 h-4 mr-1.5" /> Download Tax Report JSON
              </Button>
            </CardContent>
          </Card>

          <Card className="border-emerald-500/30 bg-emerald-500/5">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600" /> PI SCORE Verification
              </CardTitle>
              <CardDescription className="text-xs">Bank-grade creditworthiness indicator</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              <p className="text-3xl font-bold text-emerald-600">{state.v3.piScore.score} / 1000</p>
              <p className="font-semibold">Rating: {state.v3.piScore.tier}</p>
              <p className="text-muted-foreground">Eligible for Business &amp; RWA Collateral Loans.</p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Audited Ledger Transactions ({ledgerRows.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            {ledgerRows.length === 0 ? (
              <p className="text-muted-foreground py-6 text-center">No on-chain transactions recorded for this period yet.</p>
            ) : (
              ledgerRows.slice(0, 8).map((tx, idx) => (
                <div key={`${tx.reference}_${idx}`} className="rounded-lg border p-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold">{tx.reference} · {tx.type.toUpperCase()} {tx.counterparty ? `(${tx.counterparty})` : ""}</p>
                    <p className="text-muted-foreground">{new Date(tx.date).toLocaleString()}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {tx.amount > 0 && <span className="font-bold">{tx.amount.toLocaleString()} {tx.currency}</span>}
                    <Badge variant="outline" className="capitalize">{tx.status}</Badge>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <FinancialDisclaimer />
      </div>
    </TeosPageShell>
  )
}
