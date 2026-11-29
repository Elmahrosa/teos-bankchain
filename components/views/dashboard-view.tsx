"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/contexts/auth-context"
import { AppShell } from "@/components/app-shell"
import { AIComplianceAnalyst } from "@/components/ai-compliance-analyst"
import { bankingStore, useBankingStore } from "@/lib/banking-store"
import { AuditService } from "@/lib/audit"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  AlertTriangle,
  Activity,
  TrendingUp,
  Shield,
  Download,
  Clock,
  CheckCircle2,
  XCircle,
  Search,
} from "lucide-react"
import { ContactBadge } from "@/components/contact-badge"
import { useToast } from "@/hooks/use-toast"

export function DashboardView() {
  const { isAuthenticated, isLoading, user } = useAuth()
  const router = useRouter()
  const { toast } = useToast()
  const state = useBankingStore()

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/login")
    }
  }, [isAuthenticated, isLoading, router])

  useEffect(() => {
    if (user && (user.role === "user" || user.role === "individual" || user.role === "business")) {
      router.push("/client-dashboard")
    }
  }, [user, router])

  const handleAlertAction = (alertId: string, status: "investigating" | "resolved" | "false_positive") => {
    bankingStore.updateAlertStatus(alertId, status, `Updated by ${user?.name || "Compliance Officer"}`)
    AuditService.logEvent({
      eventType: "config_changed",
      userId: user?.id || "staff",
      piUsername: user?.piUsername || "compliance_pi",
      userRole: user?.role || "compliance_officer",
      resourceId: alertId,
      resourceType: "compliance_alert",
      action: `Marked alert ${alertId} as ${status}`,
    })
    toast({
      title: "Alert Updated",
      description: `Alert status changed to ${status.replace("_", " ")}.`,
    })
  }

  const handleExportAudit = (format: "csv" | "json") => {
    const records = state.transactions.map((t) => ({
      id: t.id,
      type: t.type,
      amount: t.amount,
      currency: t.currency,
      status: t.status,
      riskScore: t.riskScore,
      iso20022Ref: t.iso20022Ref,
      createdAt: t.createdAt,
    }))

    const blob =
      format === "json"
        ? new Blob([JSON.stringify({ alerts: state.alerts, transactions: records }, null, 2)], {
            type: "application/json",
          })
        : new Blob(
            [
              ["ID,Type,Amount,Currency,Status,RiskScore,ISO20022,CreatedAt"]
                .concat(
                  records.map(
                    (r) =>
                      `${r.id},${r.type},${r.amount},${r.currency},${r.status},${r.riskScore},${r.iso20022Ref},${r.createdAt}`,
                  ),
                )
                .join("\n"),
            ],
            { type: "text/csv" },
          )

    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `teos_compliance_report_${new Date().toISOString().split("T")[0]}.${format}`
    a.click()
    URL.revokeObjectURL(url)
    toast({ title: "Report Exported", description: `Downloaded ${format.toUpperCase()} compliance bundle.` })
  }

  if (isLoading || !isAuthenticated) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    )
  }

  const openAlerts = state.alerts.filter((a) => a.status === "open" || a.status === "investigating").length
  const criticalAlerts = state.alerts.filter((a) => a.severity === "critical").length
  const pendingTx = state.transactions.filter((t) => t.status === "pending" || t.status === "processing").length
  const highRiskTx = state.transactions.filter((t) => t.riskScore >= 70).length

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case "critical":
        return "bg-red-500/15 text-red-600 dark:text-red-400"
      case "high":
        return "bg-orange-500/15 text-orange-600 dark:text-orange-400"
      case "medium":
        return "bg-amber-500/15 text-amber-600 dark:text-amber-400"
      default:
        return "bg-blue-500/15 text-blue-600 dark:text-blue-400"
    }
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold tracking-tight">Compliance &amp; Operations Hub</h1>
            <p className="text-sm text-muted-foreground capitalize">
              Signed in as {user?.name} ({user?.role?.replace("_", " ")})
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => router.push("/admin")}>
              Approval Queue ({pendingTx})
            </Button>
          </div>
        </div>

        {/* Live KPI Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">Active Alerts</p>
                  <p className="text-2xl font-bold tabular-nums mt-1">{openAlerts}</p>
                </div>
                <AlertTriangle className="w-7 h-7 text-amber-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">Critical Severity</p>
                  <p className="text-2xl font-bold tabular-nums text-red-600 dark:text-red-400 mt-1">
                    {criticalAlerts}
                  </p>
                </div>
                <Shield className="w-7 h-7 text-red-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">Pending Approvals</p>
                  <p className="text-2xl font-bold tabular-nums mt-1">{pendingTx}</p>
                </div>
                <Clock className="w-7 h-7 text-primary" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">High Risk TX (&ge;70)</p>
                  <p className="text-2xl font-bold tabular-nums text-orange-600 dark:text-orange-400 mt-1">
                    {highRiskTx}
                  </p>
                </div>
                <Activity className="w-7 h-7 text-orange-500" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Gemini AI Compliance Analyst */}
        <AIComplianceAnalyst alerts={state.alerts} transactions={state.transactions} />

        {/* Interactive Monitoring Tabs */}
        <Card>
          <CardHeader>
            <CardTitle>Compliance Monitoring</CardTitle>
            <CardDescription>Real-time AML alerts, ISO-20022 risk scoring, and regulatory exports</CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="alerts" className="w-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="alerts">Alerts ({state.alerts.length})</TabsTrigger>
                <TabsTrigger value="monitoring">Risk Monitor ({state.transactions.length})</TabsTrigger>
                <TabsTrigger value="audit">Regulatory Export</TabsTrigger>
              </TabsList>

              <TabsContent value="alerts" className="space-y-3 mt-4">
                {state.alerts.map((alert) => (
                  <div key={alert.id} className="border rounded-lg p-4 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-1 flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Badge className={`text-[11px] capitalize ${getSeverityBadge(alert.severity)}`}>
                            {alert.severity}
                          </Badge>
                          <p className="font-semibold text-sm">{alert.title}</p>
                        </div>
                        <p className="text-xs text-muted-foreground">{alert.description}</p>
                        <p className="text-[11px] text-muted-foreground">
                          {new Date(alert.timestamp).toLocaleString()}
                          {alert.transactionId ? ` · TX ${alert.transactionId}` : ""}
                        </p>
                      </div>
                      <Badge variant="outline" className="capitalize shrink-0">
                        {alert.status.replace("_", " ")}
                      </Badge>
                    </div>

                    {alert.status !== "resolved" && alert.status !== "false_positive" && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {alert.status === "open" && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleAlertAction(alert.id, "investigating")}
                          >
                            <Search className="h-3.5 w-3.5 mr-1.5" />
                            Investigate
                          </Button>
                        )}
                        <Button size="sm" onClick={() => handleAlertAction(alert.id, "resolved")}>
                          <CheckCircle2 className="h-3.5 w-3.5 mr-1.5" />
                          Resolve
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleAlertAction(alert.id, "false_positive")}
                        >
                          False Positive
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </TabsContent>

              <TabsContent value="monitoring" className="space-y-3 mt-4">
                {state.transactions.map((tx) => (
                  <div key={tx.id} className="border rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm uppercase">{tx.type.replace("_", " ")}</span>
                        <Badge variant={tx.riskScore >= 70 ? "destructive" : "secondary"} className="text-xs">
                          Risk {tx.riskScore}/100
                        </Badge>
                        <Badge variant="outline" className="text-xs capitalize">
                          {tx.status}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {tx.description} · {tx.iso20022Ref}
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="font-bold text-sm tabular-nums">
                        {tx.amount.toLocaleString()} {tx.currency}
                      </span>
                      {tx.status === "pending" ? (
                        <Button size="sm" variant="outline" onClick={() => router.push("/admin")}>
                          Review
                        </Button>
                      ) : tx.status === "completed" ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <XCircle className="w-4 h-4 text-destructive" />
                      )}
                    </div>
                  </div>
                ))}
              </TabsContent>

              <TabsContent value="audit" className="space-y-4 mt-4">
                <p className="text-sm text-muted-foreground">
                  Export Central Bank of Egypt (CBE) &amp; ISO-20022 formatted compliance logs from live ledger state.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Button variant="outline" className="justify-start" onClick={() => handleExportAudit("csv")}>
                    <Download className="w-4 h-4 mr-2" />
                    Export Compliance Bundle (CSV)
                  </Button>
                  <Button variant="outline" className="justify-start" onClick={() => handleExportAudit("json")}>
                    <Download className="w-4 h-4 mr-2" />
                    Export Compliance Bundle (JSON)
                  </Button>
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Button variant="outline" className="h-16 justify-start px-5 bg-card" onClick={() => router.push("/wallets")}>
            <TrendingUp className="w-5 h-5 mr-3 text-primary" />
            <span>Treasury Wallets &amp; FX Desk</span>
          </Button>
          <Button
            variant="outline"
            className="h-16 justify-start px-5 bg-card"
            onClick={() => router.push("/transactions")}
          >
            <Activity className="w-5 h-5 mr-3 text-primary" />
            <span>Full Transaction Ledger</span>
          </Button>
        </div>

        <Card className="border-primary/20 bg-primary/5">
          <CardContent className="py-4">
            <ContactBadge variant="full" />
          </CardContent>
        </Card>
      </div>
    </AppShell>
  )
}
