"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/contexts/auth-context"
import { AppShell } from "@/components/app-shell"
import { bankingStore, useBankingStore, type SettlementRecord } from "@/lib/banking-store"
import { SettlementService } from "@/lib/settlement"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Building2, Users, ArrowRightLeft, CheckCircle2, Clock, XCircle, Coins, Download } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface ApiLedgerEntry {
  id: string
  accountId: string
  debitAmount?: number
  creditAmount?: number
  currency: string
  description: string
  timestamp: string
}

export function SettlementView() {
  const { isAuthenticated, isLoading, hasPermission } = useAuth()
  const router = useRouter()
  const { toast } = useToast()
  const state = useBankingStore()
  const [ledgerEntries, setLedgerEntries] = useState<ApiLedgerEntry[]>([])

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/login")
      return
    }
    if (!isLoading && isAuthenticated && !hasPermission("configure_settlement")) {
      router.push("/dashboard")
      return
    }

    fetch("/api/v1/ledger/ACC001")
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.entries)) setLedgerEntries(d.entries)
      })
      .catch(() => undefined)
  }, [isAuthenticated, isLoading, router, hasPermission])

  const handleReconcile = (id: string) => {
    bankingStore.reconcileSettlement(id)
    toast({ title: "Settlement Reconciled", description: `Batch ${id} matched against bank ledger.` })
  }

  const handleExportReconciliation = () => {
    const header = "ID,TransactionID,Rail,Amount,Currency,Status,ReconciliationStatus,Reference"
    const rows = state.settlements.map((s) =>
      [s.id, s.transactionId, s.rail, s.amount, s.currency, s.status, s.reconciliationStatus, s.referenceNumber].join(
        ",",
      ),
    )
    const blob = new Blob([[header, ...rows].join("\n")], { type: "text/csv" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `teos-reconciliation-${new Date().toISOString().split("T")[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)
    toast({ title: "Reconciliation Exported", description: "CSV batch file downloaded." })
  }

  if (isLoading || !isAuthenticated) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    )
  }

  const getStatusIcon = (status: SettlementRecord["status"]) => {
    switch (status) {
      case "completed":
        return <CheckCircle2 className="w-4 h-4 text-emerald-600" />
      case "failed":
        return <XCircle className="w-4 h-4 text-destructive" />
      default:
        return <Clock className="w-4 h-4 text-amber-500" />
    }
  }

  const getRailIcon = (rail: SettlementRecord["rail"]) => {
    switch (rail) {
      case "bank_transfer":
        return <Building2 className="w-5 h-5 text-primary" />
      case "agent_network":
        return <Users className="w-5 h-5 text-primary" />
      case "pi_network":
        return <Coins className="w-5 h-5 text-amber-500" />
      default:
        return <ArrowRightLeft className="w-5 h-5 text-primary" />
    }
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Settlement Rails</h1>
            <p className="text-sm text-muted-foreground">Bank transfer, agent network, and Pi Mainnet reconciliation</p>
          </div>
          <Button size="sm" variant="outline" onClick={handleExportReconciliation}>
            <Download className="w-4 h-4 mr-1.5" />
            Export CSV
          </Button>
        </div>

        <Tabs defaultValue="settlements" className="space-y-4">
          <TabsList className="grid w-full max-w-md grid-cols-3">
            <TabsTrigger value="settlements">Settlements ({state.settlements.length})</TabsTrigger>
            <TabsTrigger value="config">Rail Config</TabsTrigger>
            <TabsTrigger value="ledger">Ledger</TabsTrigger>
          </TabsList>

          <TabsContent value="settlements" className="space-y-3">
            {state.settlements.map((s) => (
              <Card key={s.id}>
                <CardContent className="p-4 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                      {getRailIcon(s.rail)}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-sm capitalize">{s.rail.replace("_", " ")}</h3>
                        {getStatusIcon(s.status)}
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Scheduled {new Date(s.scheduledDate).toLocaleDateString()} · Ref {s.referenceNumber}
                      </p>
                      <div className="flex items-center gap-2 mt-2">
                        <Badge variant="outline" className="text-xs capitalize">
                          {s.status}
                        </Badge>
                        <Badge
                          variant="secondary"
                          className={`text-xs capitalize ${
                            s.reconciliationStatus === "matched"
                              ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                              : ""
                          }`}
                        >
                          {s.reconciliationStatus}
                        </Badge>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <p className="font-bold tabular-nums">
                      {s.amount.toLocaleString()} {s.currency}
                    </p>
                    {s.reconciliationStatus !== "matched" && (
                      <Button size="sm" variant="outline" onClick={() => handleReconcile(s.id)}>
                        Reconcile
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </TabsContent>

          <TabsContent value="config" className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {Object.entries(SettlementService.CONFIGS).map(([key, config]) => (
              <Card key={key}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-base capitalize">{config.rail.replace("_", " ")}</CardTitle>
                      <CardDescription className="text-xs mt-1">
                        Settlement window: {config.processingDays} {config.processingDays === 1 ? "day" : "days"}
                      </CardDescription>
                    </div>
                    <Badge
                      variant="outline"
                      className={config.enabled ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400" : ""}
                    >
                      {config.enabled ? "Active" : "Disabled"}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="grid grid-cols-2 gap-3 text-sm tabular-nums">
                  <div>
                    <p className="text-xs text-muted-foreground">Cutoff Time</p>
                    <p className="font-medium">{config.cutoffTime}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Can Settle Today</p>
                    <p className="font-medium">{SettlementService.canSettleToday(config.rail) ? "Yes" : "No"}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Min / Max</p>
                    <p className="font-medium">
                      {config.minAmount.toLocaleString()} – {config.maxAmount.toLocaleString()}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Fee Schedule</p>
                    <p className="font-medium">
                      {(config.feePercentage * 100).toFixed(2)}% + {config.flatFee}{" "}
                      {key === "pi_network" ? "PI" : "EGP"}
                    </p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </TabsContent>

          <TabsContent value="ledger" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Double-Entry Treasury Ledger</CardTitle>
                <CardDescription>Combined settlement journal from live ledger API and state</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {ledgerEntries.map((entry) => (
                  <div key={entry.id} className="flex items-center justify-between text-sm border-b pb-2.5">
                    <div>
                      <p className="font-medium font-mono text-xs">{entry.accountId}</p>
                      <p className="text-xs text-muted-foreground">{entry.description}</p>
                    </div>
                    <div className="text-right tabular-nums">
                      {entry.debitAmount && <p className="text-red-600">-{entry.debitAmount.toLocaleString()}</p>}
                      {entry.creditAmount && (
                        <p className="text-emerald-600">+{entry.creditAmount.toLocaleString()}</p>
                      )}
                      <p className="text-xs text-muted-foreground">{entry.currency}</p>
                    </div>
                  </div>
                ))}
                {state.transactions.slice(0, 6).map((tx) => (
                  <div key={tx.id} className="flex items-center justify-between text-sm border-b pb-2.5">
                    <div>
                      <p className="font-medium font-mono text-xs">{tx.iso20022Ref}</p>
                      <p className="text-xs text-muted-foreground">{tx.description}</p>
                    </div>
                    <div className="text-right tabular-nums">
                      <p className={tx.type === "deposit" ? "text-emerald-600" : "text-foreground"}>
                        {tx.type === "deposit" ? "+" : "-"}
                        {tx.amount.toLocaleString()} {tx.currency}
                      </p>
                      <p className="text-xs text-muted-foreground capitalize">{tx.status}</p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AppShell>
  )
}
