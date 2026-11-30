"use client"

import { useState } from "react"
import { TeosPageShell } from "@/components/teos-page-shell"
import { useBankingStore } from "@/lib/banking-store"
import { DashboardExportService } from "@/lib/dashboard-export"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { FileText, Download, ShieldCheck } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

export function ReportsView() {
  const state = useBankingStore()
  const { toast } = useToast()
  const [month, setMonth] = useState("2026-12")

  const piWallet = state.wallets.find((w) => w.currency === "PI")
  const rwaCount = state.rwaAssets.reduce((s, a) => s + a.userTokensOwned, 0)
  const stakedPi = state.v3.stakingPositions.filter((s) => s.status === "active").reduce((s, p) => s + p.amountPi, 0)

  const handleExportCsv = () => {
    const rows = state.transactions.map((t) => ({
      reference: t.reference,
      type: t.type,
      amount: t.amount,
      currency: t.currency,
      status: t.status,
      description: t.description,
      date: t.createdAt,
    }))
    DashboardExportService.exportToCSV(rows, `teos-statement-${month}.csv`)
    toast({ title: "CSV Statement Downloaded", description: `teos-statement-${month}.csv` })
  }

  const handleExportTaxJson = () => {
    DashboardExportService.exportToJSON(
      {
        statementPeriod: month,
        piScore: state.v3.piScore.score,
        piWalletBalance: piWallet?.balance || 0,
        foreignRwaTokensOwned: rwaCount,
        activeStakingPi: stakedPi,
        goldGrams: state.v3.goldVault.gramsOwned,
        taxableYieldEstimatePi: Number((stakedPi * 0.12 + rwaCount * 0.11).toFixed(2)),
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
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
                <FileText className="w-6 h-6 text-[#593B8B]" />
                TEOS Financial Statements &amp; Tax Reports
              </h1>
              <Badge className="bg-emerald-600 text-white">ZK-Audited</Badge>
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              Download verified monthly bank statements, RWA dividend summaries, and CSV transaction ledgers.
            </p>
          </div>
          <Select value={month} onValueChange={setMonth}>
            <SelectTrigger className="w-40">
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
              <p>Cash Pi: <strong>{piWallet?.balance.toLocaleString()} π</strong></p>
              <p>Foreign RWA Tokens: <strong>{rwaCount} tokens</strong></p>
              <p>Staked Pi: <strong>{stakedPi} π</strong></p>
              <Button className="w-full bg-[#593B8B] text-white" onClick={handleExportCsv}>
                <Download className="w-4 h-4 mr-1.5" /> Export Statement CSV
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Annual Tax Summary</CardTitle>
              <CardDescription className="text-xs">Capital gains, staking &amp; RWA yield declaration</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <p>Estimated Annual Yield: <strong>{(stakedPi * 0.12 + rwaCount * 0.11).toFixed(2)} π</strong></p>
              <p>Gold Holdings: <strong>{state.v3.goldVault.gramsOwned}g 24K</strong></p>
              <p>Charity Deductible: <strong>{state.v3.charity2Pool.totalRaisedPi} π pool</strong></p>
              <Button variant="outline" className="w-full" onClick={handleExportTaxJson}>
                <Download className="w-4 h-4 mr-1.5" /> Download Tax Report JSON
              </Button>
            </CardContent>
          </Card>

          <Card className="border-emerald-500/30 bg-emerald-500/5">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600" /> PI SCORE Verification
              </CardTitle>
              <CardDescription className="text-xs">Bank-grade creditworthiness certificate</CardDescription>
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
            <CardTitle className="text-base">Audited Ledger Transactions ({state.transactions.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            {state.transactions.slice(0, 8).map((tx) => (
              <div key={tx.id} className="rounded-lg border p-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-semibold">{tx.reference} · {tx.description}</p>
                  <p className="text-muted-foreground">{new Date(tx.createdAt).toLocaleString()}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-bold">{tx.amount.toLocaleString()} {tx.currency}</span>
                  <Badge variant="outline" className="capitalize">{tx.status}</Badge>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </TeosPageShell>
  )
}
