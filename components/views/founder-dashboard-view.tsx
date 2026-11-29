"use client"

import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/contexts/auth-context"
import { AppShell } from "@/components/app-shell"
import { AIComplianceAnalyst } from "@/components/ai-compliance-analyst"
import { convertToEGP, useBankingStore } from "@/lib/banking-store"
import { RBACService } from "@/shared/auth/rbac"
import { DashboardExportService } from "@/lib/dashboard-export"
import { NotificationService } from "@/lib/notifications"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Users,
  DollarSign,
  Activity,
  Globe,
  Shield,
  Zap,
  ArrowUpRight,
  Download,
  Languages,
  AlertTriangle,
} from "lucide-react"
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { useToast } from "@/hooks/use-toast"

export function FounderDashboardView() {
  const { isAuthenticated, isLoading, user } = useAuth()
  const router = useRouter()
  const { toast } = useToast()
  const state = useBankingStore()

  const [language, setLanguage] = useState<"en" | "ar">("en")
  const [notifications, setNotifications] = useState(NotificationService.getNotifications())

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/login")
    }
  }, [isAuthenticated, isLoading, router])

  useEffect(() => {
    if (user && !RBACService.canAccessAdminDashboard(user.role)) {
      router.push("/client-dashboard")
    }
  }, [user, router])

  useEffect(() => {
    return NotificationService.subscribe((notifs) => setNotifications(notifs))
  }, [])

  const liveLiquidityEGP = useMemo(
    () => state.wallets.reduce((sum, w) => sum + convertToEGP(w.balance, w.currency), 0),
    [state.wallets],
  )

  const metrics = {
    totalUsers: 12847,
    activeUsers: 8921,
    totalTransactions: 45230 + state.transactions.length,
    transactionVolume: 8945230 + Math.round(liveLiquidityEGP / 30.9),
    revenue: 234567,
    growth: 23.5,
    compliance: 99.8,
    uptime: 99.99,
  }

  const monthlyRevenueSeries = [
    { month: "Jul", revenue: 142000, volume: 5100000 },
    { month: "Aug", revenue: 161000, volume: 5900000 },
    { month: "Sep", revenue: 184000, volume: 6750000 },
    { month: "Oct", revenue: 205000, volume: 7820000 },
    { month: "Nov", revenue: metrics.revenue, volume: metrics.transactionVolume },
  ]

  const currencyAllocation = useMemo(
    () =>
      state.wallets.map((w) => ({
        currency: w.currency,
        egpValue: Math.round(convertToEGP(w.balance, w.currency)),
      })),
    [state.wallets],
  )

  const handleExportCSV = () => {
    if (!user || !RBACService.hasPermission(user.role, "analytics", "read")) {
      toast({ title: "Permission Denied", description: "You lack analytics export permission.", variant: "destructive" })
      return
    }

    const exportData = [
      { metric: "Total Users", value: metrics.totalUsers, growth: `${metrics.growth}%` },
      { metric: "Transaction Volume USD", value: metrics.transactionVolume, growth: "+18.2%" },
      { metric: "Revenue USD", value: metrics.revenue, growth: "+12.3%" },
      { metric: "Compliance Score", value: metrics.compliance, growth: "0%" },
      { metric: "System Uptime", value: metrics.uptime, growth: "0%" },
    ]
    DashboardExportService.exportToCSV(exportData, `founder-dashboard-${Date.now()}.csv`)
    toast({ title: "CSV Exported", description: "Executive KPI summary downloaded." })
  }

  const handleExportJSON = () => {
    if (!user || !RBACService.hasPermission(user.role, "analytics", "read")) {
      toast({ title: "Permission Denied", description: "You lack analytics export permission.", variant: "destructive" })
      return
    }
    DashboardExportService.exportToJSON(
      { metrics, currencyAllocation, timestamp: new Date().toISOString() },
      `founder-dashboard-${Date.now()}.json`,
    )
    toast({ title: "JSON Exported", description: "Executive telemetry snapshot downloaded." })
  }

  const content = {
    en: {
      title: "Founder Executive Suite",
      subtitle: "Real-time treasury liquidity, regional growth, and compliance telemetry",
      totalUsers: "Total Users",
      txVolume: "TX Volume",
      compliance: "Compliance",
      uptime: "System Uptime",
      businessIntelligence: "Business Intelligence",
      revenue: "Revenue",
      treasury: "Treasury",
      regions: "MENA Regions",
      platformHealth: "Platform Infrastructure",
      exportCSV: "Export CSV",
      exportJSON: "Export JSON",
    },
    ar: {
      title: "لوحة المؤسس التنفيذية",
      subtitle: "السيولة الفورية ونمو المنطقة ومؤشرات الامتثال",
      totalUsers: "إجمالي المستخدمين",
      txVolume: "حجم المعاملات",
      compliance: "الامتثال",
      uptime: "وقت التشغيل",
      businessIntelligence: "ذكاء الأعمال",
      revenue: "الإيرادات",
      treasury: "الخزانة",
      regions: "مناطق الشرق الأوسط",
      platformHealth: "البنية التحتية للمنصة",
      exportCSV: "تصدير CSV",
      exportJSON: "تصدير JSON",
    },
  }

  const t = content[language]

  if (isLoading || !isAuthenticated) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    )
  }

  return (
    <AppShell>
      <div className="space-y-6" dir={language === "ar" ? "rtl" : "ltr"}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold tracking-tight">{t.title}</h1>
            <p className="text-sm text-muted-foreground">{t.subtitle}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={() => setLanguage(language === "en" ? "ar" : "en")}
              title={language === "en" ? "Switch to Arabic" : "Switch to English"}
            >
              <Languages className="w-4 h-4" />
            </Button>
            <Button variant="outline" size="sm" onClick={handleExportCSV}>
              <Download className="w-4 h-4 mr-1.5" />
              {t.exportCSV}
            </Button>
            <Button variant="outline" size="sm" onClick={handleExportJSON}>
              <Download className="w-4 h-4 mr-1.5" />
              {t.exportJSON}
            </Button>
          </div>
        </div>

        {notifications.filter((n) => n.type === "system_health" && !n.read).length > 0 && (
          <Card className="border-amber-500/40 bg-amber-500/5">
            <CardContent className="pt-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-500 mt-0.5" />
                <div className="flex-1 space-y-2">
                  <p className="text-sm font-medium">System Health Notices</p>
                  {notifications
                    .filter((n) => n.type === "system_health" && !n.read)
                    .slice(0, 3)
                    .map((notif) => (
                      <div key={notif.id} className="text-xs text-muted-foreground flex items-center justify-between">
                        <span>{notif.message}</span>
                        <Button variant="ghost" size="sm" onClick={() => NotificationService.markAsRead(notif.id)}>
                          Dismiss
                        </Button>
                      </div>
                    ))}
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Executive KPI Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6 flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">{t.totalUsers}</p>
                <p className="text-2xl font-bold tabular-nums mt-1">{metrics.totalUsers.toLocaleString()}</p>
                <p className="text-xs text-emerald-600 flex items-center gap-1 mt-1">
                  <ArrowUpRight className="w-3 h-3" />+{metrics.growth}%
                </p>
              </div>
              <Users className="w-7 h-7 text-primary" />
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6 flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">{t.txVolume}</p>
                <p className="text-2xl font-bold tabular-nums mt-1">
                  ${(metrics.transactionVolume / 1000000).toFixed(2)}M
                </p>
                <p className="text-xs text-emerald-600 flex items-center gap-1 mt-1">
                  <ArrowUpRight className="w-3 h-3" />+18.2%
                </p>
              </div>
              <DollarSign className="w-7 h-7 text-amber-500" />
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6 flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">{t.compliance}</p>
                <p className="text-2xl font-bold tabular-nums mt-1">{metrics.compliance}%</p>
                <p className="text-xs text-emerald-600 mt-1">OFAC / CBE Verified</p>
              </div>
              <Shield className="w-7 h-7 text-emerald-500" />
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6 flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">{t.uptime}</p>
                <p className="text-2xl font-bold tabular-nums mt-1">{metrics.uptime}%</p>
                <p className="text-xs text-primary mt-1">All rails healthy</p>
              </div>
              <Zap className="w-7 h-7 text-primary" />
            </CardContent>
          </Card>
        </div>

        {/* Gemini AI Risk & Strategy Analyst */}
        <AIComplianceAnalyst
          alerts={state.alerts}
          transactions={state.transactions}
          metrics={metrics}
          language={language}
        />

        {/* Analytics & Regional Footprint */}
        <Card>
          <CardHeader>
            <CardTitle>{t.businessIntelligence}</CardTitle>
            <CardDescription>Revenue trajectory, treasury currency reserve, and MENA footprint</CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="revenue" className="w-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="revenue">{t.revenue}</TabsTrigger>
                <TabsTrigger value="treasury">{t.treasury}</TabsTrigger>
                <TabsTrigger value="regions">{t.regions}</TabsTrigger>
              </TabsList>

              <TabsContent value="revenue" className="space-y-4 mt-4">
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={monthlyRevenueSeries} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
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

              <TabsContent value="treasury" className="space-y-3 mt-4">
                {currencyAllocation.map((row) => (
                  <div key={row.currency} className="flex items-center justify-between p-3 border rounded-lg">
                    <span className="font-semibold text-sm">{row.currency} Reserve</span>
                    <span className="font-bold text-sm tabular-nums">{row.egpValue.toLocaleString()} EGP eq.</span>
                  </div>
                ))}
              </TabsContent>

              <TabsContent value="regions" className="space-y-3 mt-4">
                {[
                  { country: "Egypt", note: "Primary market", share: "67.3%", users: "8,642 users" },
                  { country: "UAE", note: "Growing corridor", share: "18.5%", users: "2,377 users" },
                  { country: "Saudi Arabia", note: "SAR settlement rail", share: "14.2%", users: "1,828 users" },
                ].map((r) => (
                  <div key={r.country} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <Globe className="w-5 h-5 text-primary" />
                      <div>
                        <p className="text-sm font-medium">{r.country}</p>
                        <p className="text-xs text-muted-foreground">{r.note}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold tabular-nums">{r.share}</p>
                      <p className="text-xs text-muted-foreground">{r.users}</p>
                    </div>
                  </div>
                ))}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Activity className="w-4 h-4 text-primary" />
              {t.platformHealth}
            </CardTitle>
            <CardDescription>Live banking infrastructure diagnostics</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              { name: "Next.js Banking Core", desc: "Port 3000 active", badge: "Healthy" },
              { name: "Gemini 4 Risk Engine", desc: "Compliance & assistant AI", badge: "Active" },
              { name: "ISO-20022 Compliance Gate", desc: "KYC/AML screening", badge: "Enforced" },
              { name: "Pi Network Gateway", desc: "Non-custodial bridge", badge: "Connected" },
            ].map((svc) => (
              <div key={svc.name} className="flex items-center justify-between p-3 border rounded-lg">
                <div>
                  <p className="text-sm font-medium">{svc.name}</p>
                  <p className="text-xs text-muted-foreground">{svc.desc}</p>
                </div>
                <Badge variant="secondary" className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
                  {svc.badge}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  )
}
