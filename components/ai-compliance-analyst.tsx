"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { ShieldCheck, RefreshCw, AlertTriangle, CheckCircle2 } from "lucide-react"
import type { ComplianceAlert } from "@/lib/compliance"
import type { UnifiedTransaction } from "@/lib/banking-store"

interface InsightResult {
  executiveSummary: string
  riskPosture: string
  priorityActions: { title: string; rationale: string; severity: string }[]
  amlPatternFindings: string[]
}

export function AIComplianceAnalyst({
  alerts,
  transactions,
  metrics,
  language = "en",
}: {
  alerts: ComplianceAlert[]
  transactions: UnifiedTransaction[]
  metrics?: Record<string, any>
  language?: "en" | "ar"
}) {
  const [analysis, setAnalysis] = useState<InsightResult | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const runAnalysis = async () => {
    setIsLoading(true)
    setError(null)
    try {
      const response = await fetch("/api/ai/compliance-insights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ alerts, transactions, metrics, language }),
      })
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.error || "Unable to generate risk assessment.")
      }
      setAnalysis(data)
    } catch (err: any) {
      setError(err?.message || "Failed to analyze compliance state.")
    } finally {
      setIsLoading(false)
    }
  }

  const postureTone = (posture: string) => {
    switch (posture?.toLowerCase()) {
      case "critical":
        return "text-destructive border-destructive/30 bg-destructive/10"
      case "high":
        return "text-orange-600 dark:text-orange-400 border-orange-500/30 bg-orange-500/10"
      case "elevated":
        return "text-amber-600 dark:text-amber-400 border-amber-500/30 bg-amber-500/10"
      default:
        return "text-emerald-600 dark:text-emerald-400 border-emerald-500/30 bg-emerald-500/10"
    }
  }

  return (
    <Card className="border border-border">
      <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
        <div>
          <CardTitle className="text-base flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-primary" />
            {language === "ar" ? "محلل المخاطر والامتثال الذكي" : "AI Risk & Compliance Analyst"}
          </CardTitle>
          <CardDescription>
            {language === "ar"
              ? "تحليل فوري لأنماط مكافحة غسل الأموال والتنبيهات"
              : "Synthesizes live AML alerts, transaction risk scores, and settlement posture"}
          </CardDescription>
        </div>
        <Button size="sm" onClick={runAnalysis} disabled={isLoading} className="shrink-0 whitespace-nowrap">
          <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${isLoading ? "animate-spin" : ""}`} />
          {isLoading
            ? language === "ar"
              ? "جارٍ التحليل..."
              : "Analyzing..."
            : analysis
              ? language === "ar"
                ? "إعادة التحليل"
                : "Refresh Brief"
              : language === "ar"
                ? "تشغيل التحليل"
                : "Run Risk Brief"}
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && (
          <div className="p-3 rounded-lg border border-destructive/30 bg-destructive/10 text-destructive text-xs flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {!analysis && !error && !isLoading && (
          <div className="py-4 text-sm text-muted-foreground">
            {language === "ar"
              ? "انقر على «تشغيل التحليل» لتوليد ملخص امتثال تنفيذي فوري."
              : "Click Run Risk Brief to generate an executive AML/KYC assessment over active alerts and transactions."}
          </div>
        )}

        {analysis && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border">
              <span className="text-xs font-medium text-muted-foreground">Assessed Risk Posture</span>
              <span
                className={`text-xs font-semibold px-2.5 py-1 rounded-md border capitalize ${postureTone(
                  analysis.riskPosture,
                )}`}
              >
                {analysis.riskPosture}
              </span>
            </div>

            <p className="text-sm leading-relaxed text-foreground">{analysis.executiveSummary}</p>

            {analysis.priorityActions?.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-muted-foreground">Priority Actions</p>
                <div className="divide-y divide-border border border-border rounded-lg">
                  {analysis.priorityActions.map((act, idx) => (
                    <div key={idx} className="p-3 flex items-start justify-between gap-3">
                      <div className="space-y-0.5 min-w-0">
                        <p className="text-sm font-medium text-foreground">{act.title}</p>
                        <p className="text-xs text-muted-foreground">{act.rationale}</p>
                      </div>
                      <span className="text-xs font-medium capitalize text-muted-foreground shrink-0">
                        {act.severity}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {analysis.amlPatternFindings?.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-muted-foreground">AML Pattern Observations</p>
                <ul className="space-y-1">
                  {analysis.amlPatternFindings.map((finding, idx) => (
                    <li key={idx} className="text-xs text-muted-foreground flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
                      <span>{finding}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
