"use client"

import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/contexts/auth-context"
import { AppShell } from "@/components/app-shell"
import { useBankingStore, type UnifiedTransaction } from "@/lib/banking-store"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  ArrowUpRight,
  ArrowDownLeft,
  ArrowLeftRight,
  Clock,
  CheckCircle2,
  XCircle,
  Loader2,
  Search,
  Download,
} from "lucide-react"

export function TransactionsView() {
  const { isAuthenticated, isLoading } = useAuth()
  const router = useRouter()
  const state = useBankingStore()

  const [query, setQuery] = useState("")
  const [typeFilter, setTypeFilter] = useState("all")
  const [statusFilter, setStatusFilter] = useState("all")
  const [selectedTxn, setSelectedTxn] = useState<UnifiedTransaction | null>(null)

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/login")
    }
  }, [isAuthenticated, isLoading, router])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return state.transactions.filter((tx) => {
      if (typeFilter !== "all" && tx.type !== typeFilter) return false
      if (statusFilter !== "all" && tx.status !== statusFilter) return false
      if (q) {
        const match =
          tx.description.toLowerCase().includes(q) ||
          tx.reference.toLowerCase().includes(q) ||
          tx.iso20022Ref.toLowerCase().includes(q) ||
          (tx.counterparty || "").toLowerCase().includes(q)
        if (!match) return false
      }
      return true
    })
  }, [state.transactions, query, typeFilter, statusFilter])

  const exportCsv = () => {
    const header = "Reference,Type,Amount,Currency,Status,RiskScore,ISO20022,Description,CreatedAt"
    const rows = filtered.map((t) =>
      [
        t.reference,
        t.type,
        t.amount,
        t.currency,
        t.status,
        t.riskScore,
        t.iso20022Ref,
        `"${t.description.replace(/"/g, '""')}"`,
        t.createdAt,
      ].join(","),
    )
    const blob = new Blob([[header, ...rows].join("\n")], { type: "text/csv" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `teos-transactions-${new Date().toISOString().split("T")[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  if (isLoading || !isAuthenticated) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    )
  }

  const getStatusIcon = (status: UnifiedTransaction["status"]) => {
    switch (status) {
      case "completed":
        return <CheckCircle2 className="w-4 h-4 text-emerald-600" />
      case "rejected":
      case "failed":
        return <XCircle className="w-4 h-4 text-destructive" />
      case "processing":
        return <Loader2 className="w-4 h-4 text-primary animate-spin" />
      default:
        return <Clock className="w-4 h-4 text-amber-500" />
    }
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Transaction Ledger</h1>
            <p className="text-sm text-muted-foreground">ISO-20022 verified deposits, withdrawals, transfers, and FX swaps</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={exportCsv} disabled={filtered.length === 0}>
              <Download className="w-4 h-4 mr-1.5" />
              Export CSV
            </Button>
            <Button size="sm" onClick={() => router.push("/deposit")}>
              New Deposit
            </Button>
          </div>
        </div>

        {/* Filter Bar */}
        <Card>
          <CardContent className="pt-5 grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="sm:col-span-2 relative">
              <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-3" />
              <Input
                placeholder="Search reference, ISO-20022, counterparty..."
                className="pl-9"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="deposit">Deposit</SelectItem>
                <SelectItem value="withdrawal">Withdrawal</SelectItem>
                <SelectItem value="transfer">Transfer</SelectItem>
                <SelectItem value="fx_swap">FX Swap</SelectItem>
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
              </SelectContent>
            </Select>
          </CardContent>
        </Card>

        {filtered.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center space-y-3">
              <p className="text-muted-foreground">No matching transactions found.</p>
              <Button onClick={() => router.push("/deposit")}>Make a Deposit</Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {filtered.map((txn) => (
              <Card
                key={txn.id}
                className="hover:border-primary/40 transition-colors cursor-pointer"
                onClick={() => setSelectedTxn(txn)}
              >
                <CardContent className="p-4 flex items-center justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                        txn.type === "deposit"
                          ? "bg-emerald-500/10"
                          : txn.type === "fx_swap"
                            ? "bg-primary/10"
                            : "bg-amber-500/10"
                      }`}
                    >
                      {txn.type === "deposit" ? (
                        <ArrowDownLeft className="w-5 h-5 text-emerald-600" />
                      ) : txn.type === "fx_swap" ? (
                        <ArrowLeftRight className="w-5 h-5 text-primary" />
                      ) : (
                        <ArrowUpRight className="w-5 h-5 text-amber-600" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-sm capitalize">{txn.type.replace("_", " ")}</h3>
                        {getStatusIcon(txn.status)}
                        <span className="text-xs font-mono text-muted-foreground hidden sm:inline">
                          {txn.iso20022Ref}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5 truncate">{txn.description}</p>
                      <div className="flex flex-wrap items-center gap-1.5 mt-2">
                        <Badge variant="outline" className="text-[11px] capitalize">
                          {txn.status}
                        </Badge>
                        {txn.approvalTier !== "auto" && (
                          <Badge variant="secondary" className="text-[11px] capitalize">
                            {txn.approvalTier.replace("_", " ")}
                          </Badge>
                        )}
                        <Badge variant="secondary" className="text-[11px] tabular-nums">
                          Risk {txn.riskScore}
                        </Badge>
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p
                      className={`font-bold tabular-nums ${
                        txn.type === "deposit" ? "text-emerald-600 dark:text-emerald-400" : "text-foreground"
                      }`}
                    >
                      {txn.type === "deposit" ? "+" : "-"}
                      {txn.amount.toLocaleString()} {txn.currency}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {new Date(txn.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* ISO-20022 Transaction Detail Modal */}
      <Dialog open={!!selectedTxn} onOpenChange={() => setSelectedTxn(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="capitalize">{selectedTxn?.type.replace("_", " ")} Receipt</DialogTitle>
            <DialogDescription className="font-mono text-xs">{selectedTxn?.iso20022Ref}</DialogDescription>
          </DialogHeader>
          {selectedTxn && (
            <div className="space-y-3 text-sm">
              <div className="flex justify-between py-2 border-b">
                <span className="text-muted-foreground">Amount</span>
                <span className="font-bold tabular-nums">
                  {selectedTxn.amount.toLocaleString()} {selectedTxn.currency}
                </span>
              </div>
              <div className="flex justify-between py-2 border-b">
                <span className="text-muted-foreground">Status</span>
                <Badge variant="outline" className="capitalize">
                  {selectedTxn.status}
                </Badge>
              </div>
              <div className="flex justify-between py-2 border-b">
                <span className="text-muted-foreground">Reference</span>
                <span className="font-mono">{selectedTxn.reference}</span>
              </div>
              {selectedTxn.counterparty && (
                <div className="flex justify-between py-2 border-b">
                  <span className="text-muted-foreground">Counterparty</span>
                  <span>{selectedTxn.counterparty}</span>
                </div>
              )}
              <div className="flex justify-between py-2 border-b">
                <span className="text-muted-foreground">Compliance Risk Score</span>
                <span className="font-semibold tabular-nums">{selectedTxn.riskScore}/100</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-muted-foreground">Timestamp</span>
                <span>{new Date(selectedTxn.createdAt).toLocaleString()}</span>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AppShell>
  )
}
