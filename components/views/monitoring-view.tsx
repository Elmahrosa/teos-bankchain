"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/contexts/auth-context"
import { AppShell } from "@/components/app-shell"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { AlertTriangle, CheckCircle2, XCircle, RefreshCw, Trash2 } from "lucide-react"
import { APIClient } from "@/lib/api-client"

export function MonitoringView() {
  const { isAuthenticated, isLoading, user } = useAuth()
  const router = useRouter()
  const [failedRequests, setFailedRequests] = useState<any[]>([])
  const [healthStatus, setHealthStatus] = useState<any>(null)
  const [isChecking, setIsChecking] = useState(false)

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/login")
      return
    }
    setFailedRequests(APIClient.getFailedRequests())
    checkHealth()
  }, [isAuthenticated, isLoading, router])

  const checkHealth = async () => {
    setIsChecking(true)
    const started = performance.now()
    try {
      const res = await fetch("/api/v1/health", { cache: "no-store" })
      const data = await res.json()
      setHealthStatus({
        ...data,
        latencyMs: Math.round(performance.now() - started),
      })
    } catch (error: any) {
      setHealthStatus({
        status: "unhealthy",
        error: error.message,
        timestamp: new Date().toISOString(),
      })
    } finally {
      setIsChecking(false)
    }
  }

  const clearFailures = () => {
    APIClient.clearFailedRequests()
    setFailedRequests([])
  }

  if (isLoading || !isAuthenticated) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    )
  }

  const isStaff =
    user?.role === "founder" ||
    user?.role === "bank_admin" ||
    user?.role === "compliance_officer" ||
    user?.role === "operations"

  if (!isStaff) {
    return (
      <AppShell>
        <Card>
          <CardHeader>
            <CardTitle>Access Denied</CardTitle>
            <CardDescription>Staff credentials are required to inspect API diagnostics.</CardDescription>
          </CardHeader>
        </Card>
      </AppShell>
    )
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">API &amp; Infrastructure Monitor</h1>
          <p className="text-sm text-muted-foreground">Live same-origin API health checks and request diagnostics</p>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Core Banking API Health</CardTitle>
                <CardDescription>Checks /api/v1/health endpoint latency and service status</CardDescription>
              </div>
              <Button size="sm" variant="outline" onClick={checkHealth} disabled={isChecking}>
                <RefreshCw className={`w-4 h-4 mr-1.5 ${isChecking ? "animate-spin" : ""}`} />
                Refresh
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {healthStatus ? (
              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2">
                  {healthStatus.status === "healthy" ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                  ) : (
                    <XCircle className="w-5 h-5 text-destructive" />
                  )}
                  <span className="font-semibold capitalize">{healthStatus.status}</span>
                  {typeof healthStatus.latencyMs === "number" && (
                    <Badge variant="secondary" className="tabular-nums">
                      {healthStatus.latencyMs}ms
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  Last checked: {new Date(healthStatus.timestamp).toLocaleString()}
                </p>
                {healthStatus.error && (
                  <div className="mt-2 p-2.5 bg-destructive/10 rounded text-xs text-destructive">
                    {healthStatus.error}
                  </div>
                )}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">Running diagnostic check...</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Failed API Calls</CardTitle>
                <CardDescription>Client network failure log</CardDescription>
              </div>
              <div className="flex gap-2 items-center">
                <Badge variant={failedRequests.length > 0 ? "destructive" : "secondary"}>
                  {failedRequests.length}
                </Badge>
                {failedRequests.length > 0 && (
                  <Button size="sm" variant="outline" onClick={clearFailures}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {failedRequests.length === 0 ? (
              <div className="text-center py-8 text-sm text-muted-foreground">No failed API calls recorded.</div>
            ) : (
              <div className="space-y-3">
                {failedRequests.slice(0, 10).map((request, idx) => (
                  <div key={idx} className="border rounded-lg p-3 space-y-1.5">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-destructive" />
                      <p className="font-medium text-sm">
                        {request.method} {request.path}
                      </p>
                    </div>
                    <p className="text-xs text-muted-foreground">{request.error.message}</p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(request.timestamp).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  )
}
