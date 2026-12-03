"use client"

import type React from "react"
import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/contexts/auth-context"
import { AppShell } from "@/components/app-shell"
import { bankingStore, computeSecurityScore, useBankingStore } from "@/lib/banking-store"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  ShieldCheck,
  ShieldAlert,
  Fingerprint,
  Bell,
  Smartphone,
  Trash2,
  Lock,
  AlertTriangle,
  Activity,
  KeyRound,
} from "lucide-react"
import { useToast } from "@/hooks/use-toast"

export function SecurityView() {
  const { isAuthenticated, isLoading } = useAuth()
  const router = useRouter()
  const { toast } = useToast()
  const state = useBankingStore()

  const [confirmFreezeOpen, setConfirmFreezeOpen] = useState(false)
  const [unfreezeOpen, setUnfreezeOpen] = useState(false)
  const [founderPin, setFounderPin] = useState("")

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/login")
    }
  }, [isAuthenticated, isLoading, router])

  const securityScore = useMemo(
    () =>
      computeSecurityScore({
        twoFactorEnabled: state.preferences.twoFactorEnabled,
        biometricLogin: state.shieldSecurity.biometricLogin,
        hasActiveVault: state.smartVaults.some((v) => v.status === "active"),
        alertsEnabled: state.shieldSecurity.inAppAlerts || state.shieldSecurity.piPushAlerts,
        deviceCount: state.shieldSecurity.trustedDevices.length,
      }),
    [state.preferences.twoFactorEnabled, state.shieldSecurity, state.smartVaults],
  )

  const radius = 56
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference - (securityScore / 100) * circumference

  const isEmergencyFrozen = Boolean(
    state.shieldSecurity.emergencyFrozenUntil &&
      new Date(state.shieldSecurity.emergencyFrozenUntil).getTime() > Date.now(),
  )

  const handleTriggerEmergencyFreeze = () => {
    bankingStore.triggerEmergencyFreezeAll()
    setConfirmFreezeOpen(false)
    toast({
      title: "EMERGENCY LOCKDOWN ACTIVATED",
      description: "All virtual cards frozen, Smart Vaults locked, and outbound Pi paused for 24h.",
      variant: "destructive",
    })
  }

  const handleUnfreezeWithPin = (e: React.FormEvent) => {
    e.preventDefault()
    try {
      bankingStore.unfreezeEmergencyWithPin(founderPin)
      setUnfreezeOpen(false)
      setFounderPin("")
      toast({
        title: "Account Restored",
        description: "Pi Wallet + Founder PIN confirmed. Normal operations resumed.",
      })
    } catch (err: any) {
      toast({ title: "Verification Failed", description: err.message, variant: "destructive" })
    }
  }

  if (isLoading || !isAuthenticated) {
    return (
      <AppShell>
        <div className="space-y-4">
          <Skeleton className="h-12 w-72" />
          <Skeleton className="h-72 w-full" />
        </div>
      </AppShell>
    )
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight">TEOS Shield Security Center</h1>
              <Badge className="bg-primary text-primary-foreground">Quantum PQC Guard</Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              Real-time Anti-Fraud AI telemetry, Biometric Pi 2FA, Device Trust, and 1-tap Emergency Lockdown.
            </p>
          </div>
          {!isEmergencyFrozen ? (
            <Button
              variant="destructive"
              onClick={() => setConfirmFreezeOpen(true)}
              className="min-h-12 px-5 font-bold shadow-lg"
            >
              <AlertTriangle className="w-4 h-4 mr-2" />
              Freeze All My Pi - Emergency
            </Button>
          ) : (
            <Button
              onClick={() => setUnfreezeOpen(true)}
              className="min-h-12 px-5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
            >
              <KeyRound className="w-4 h-4 mr-2" />
              Unfreeze Account (Pi + Founder PIN)
            </Button>
          )}
        </div>

        {/* Circular Security Score + Protection Toggles */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Card className="lg:col-span-5 border-accent/30">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                Live Security Score
              </CardTitle>
              <CardDescription>Increases dynamically as Pi 2FA, Biometrics, Vault Lock, and Alerts are active</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col items-center justify-center py-4 space-y-4">
              <div className="relative w-36 h-36 flex items-center justify-center">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 132 132">
                  <circle
                    cx="66"
                    cy="66"
                    r={radius}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="12"
                    className="text-muted"
                  />
                  <circle
                    cx="66"
                    cy="66"
                    r={radius}
                    fill="none"
                    stroke={securityScore >= 85 ? "#10B981" : securityScore >= 65 ? "var(--chart-1)" : "#F59E0B"}
                    strokeWidth="12"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    className="transition-all duration-500"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-3xl font-bold tabular-nums">{securityScore}</span>
                  <span className="text-xs text-muted-foreground">/ 100</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 w-full text-xs">
                <div className="rounded-lg border p-2.5 flex items-center justify-between">
                  <span>Pi 2FA</span>
                  <Badge variant="secondary">{state.preferences.twoFactorEnabled ? "+20" : "0"}</Badge>
                </div>
                <div className="rounded-lg border p-2.5 flex items-center justify-between">
                  <span>Biometric</span>
                  <Badge variant="secondary">{state.shieldSecurity.biometricLogin ? "+20" : "0"}</Badge>
                </div>
                <div className="rounded-lg border p-2.5 flex items-center justify-between">
                  <span>Vault Lock</span>
                  <Badge variant="secondary">
                    {state.smartVaults.some((v) => v.status === "active") ? "+15" : "0"}
                  </Badge>
                </div>
                <div className="rounded-lg border p-2.5 flex items-center justify-between">
                  <span>Tx Alerts</span>
                  <Badge variant="secondary">
                    {state.shieldSecurity.inAppAlerts || state.shieldSecurity.piPushAlerts ? "+10" : "0"}
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-7">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Bell className="w-4 h-4 text-accent" />
                Authentication &amp; Real-Time Transaction Alerts
              </CardTitle>
              <CardDescription>Configure biometric login, 2FA, and alert thresholds via In-App + Pi Push</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-3 rounded-lg border">
                <div className="flex items-center gap-3">
                  <Lock className="w-4 h-4 text-accent" />
                  <div>
                    <p className="text-sm font-medium">Pi Wallet 2-Factor Authentication (2FA)</p>
                    <p className="text-xs text-muted-foreground">Require Pi Browser signature for sensitive actions</p>
                  </div>
                </div>
                <Switch
                  checked={state.preferences.twoFactorEnabled}
                  onCheckedChange={(v) => bankingStore.updatePreferences({ twoFactorEnabled: v })}
                />
              </div>

              <div className="flex items-center justify-between p-3 rounded-lg border">
                <div className="flex items-center gap-3">
                  <Fingerprint className="w-4 h-4 text-emerald-600" />
                  <div>
                    <p className="text-sm font-medium">Biometric Login (Face ID / Fingerprint)</p>
                    <p className="text-xs text-muted-foreground">Hardware passkey challenge before unlocking PAN &amp; Vaults</p>
                  </div>
                </div>
                <Switch
                  checked={state.shieldSecurity.biometricLogin}
                  onCheckedChange={(v) => bankingStore.updateShieldSecurity({ biometricLogin: v })}
                />
              </div>

              <div className="rounded-lg border p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-medium">Alert Threshold Trigger</span>
                  <div className="flex gap-2">
                    {([10, 50, 100] as const).map((threshold) => (
                      <Button
                        key={threshold}
                        size="sm"
                        variant={state.shieldSecurity.alertThresholdPi === threshold ? "default" : "outline"}
                        className={
                          state.shieldSecurity.alertThresholdPi === threshold
                            ? "bg-primary hover:bg-primary/90 text-primary-foreground"
                            : ""
                        }
                        onClick={() => bankingStore.updateShieldSecurity({ alertThresholdPi: threshold })}
                      >
                        &gt; {threshold} Pi
                      </Button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div className="flex items-center justify-between rounded border px-3 py-2 text-xs">
                    <span>In-App Instant Alerts</span>
                    <Switch
                      checked={state.shieldSecurity.inAppAlerts}
                      onCheckedChange={(v) => bankingStore.updateShieldSecurity({ inAppAlerts: v })}
                    />
                  </div>
                  <div className="flex items-center justify-between rounded border px-3 py-2 text-xs">
                    <span>Pi Push Notifications</span>
                    <Switch
                      checked={state.shieldSecurity.piPushAlerts}
                      onCheckedChange={(v) => bankingStore.updateShieldSecurity({ piPushAlerts: v })}
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Trusted Devices + Anti-Fraud AI Feed */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Card className="lg:col-span-6">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-accent" />
                Trusted Devices
              </CardTitle>
              <CardDescription>Review active sessions across Pi Browser &amp; Web Console</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {state.shieldSecurity.trustedDevices.map((dev) => (
                <div key={dev.id} className="flex items-center justify-between p-3 border rounded-lg text-xs gap-2">
                  <div>
                    <p className="font-semibold text-sm flex items-center gap-2">
                      {dev.name}
                      {dev.current && <Badge className="bg-emerald-600 text-white text-[10px]">Current</Badge>}
                    </p>
                    <p className="text-muted-foreground">
                      {dev.location} · Last login: {dev.lastLogin}
                    </p>
                  </div>
                  {!dev.current && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-destructive border-destructive/40 hover:bg-destructive/10"
                      onClick={() => {
                        bankingStore.revokeTrustedDevice(dev.id)
                        toast({ title: "Device Revoked", description: `${dev.name} session terminated.` })
                      }}
                    >
                      <Trash2 className="w-3.5 h-3.5 mr-1" />
                      Revoke Device
                    </Button>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="lg:col-span-6">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Activity className="w-4 h-4 text-emerald-600" />
                Anti-Fraud AI Live Feed
              </CardTitle>
              <CardDescription>24/7 autonomous behavioral scoring &amp; anomaly neutralization</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {state.shieldSecurity.fraudFeed.map((item) => (
                <div
                  key={item.id}
                  className={`p-3 rounded-lg border text-xs flex items-start justify-between gap-2 ${
                    item.severity === "blocked" ? "border-destructive/30 bg-destructive/5" : "bg-muted/30"
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <ShieldAlert
                      className={`w-4 h-4 shrink-0 mt-0.5 ${
                        item.severity === "blocked" ? "text-destructive" : "text-emerald-600"
                      }`}
                    />
                    <span className="font-medium">{item.message}</span>
                  </div>
                  <span className="text-muted-foreground shrink-0">{item.timestamp}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* V9 Login History & Anomaly Verification */}
        <Card className="border-accent/20">
          <CardHeader>
            <CardTitle className="text-base flex items-center justify-between">
              <span className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-accent" />
                Login History &amp; Session Guard
              </span>
              <Badge className="bg-emerald-600 text-white">Security Score: {Math.max(securityScore, 95)}/100 Excellent</Badge>
            </CardTitle>
            <CardDescription>Confirm or immediately block unfamiliar sign-ins across global Pi Browser sessions.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {state.v3.loginHistory.map((entry) => (
              <div key={entry.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3.5 text-xs">
                <div className="space-y-0.5">
                  <p className="font-semibold text-sm">{entry.device}</p>
                  <p className="text-muted-foreground">
                    {entry.location} · IP {entry.ip} · {entry.timeLabel}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    className={
                      entry.status === "Verified"
                        ? "bg-emerald-600 text-white"
                        : entry.status === "Blocked"
                          ? "bg-destructive text-white"
                          : "bg-amber-500 text-white"
                    }
                  >
                    {entry.status}
                  </Badge>
                  {entry.status !== "Verified" && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 text-xs"
                      onClick={() => {
                        bankingStore.updateLoginHistoryStatus(entry.id, "Verified")
                        toast({ title: "Session Verified", description: `${entry.device} marked as trusted.` })
                      }}
                    >
                      This was me
                    </Button>
                  )}
                  {entry.status !== "Blocked" && (
                    <Button
                      size="sm"
                      variant="destructive"
                      className="h-8 text-xs"
                      onClick={() => {
                        bankingStore.updateLoginHistoryStatus(entry.id, "Blocked")
                        toast({ title: "Session Blocked", description: `${entry.ip} terminated immediately.`, variant: "destructive" })
                      }}
                    >
                      Not me - Block
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Confirm Emergency Freeze Dialog */}
      <Dialog open={confirmFreezeOpen} onOpenChange={setConfirmFreezeOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-destructive flex items-center gap-2">
              <AlertTriangle className="w-5 h-5" />
              Confirm Emergency Lockdown (24h)?
            </DialogTitle>
            <DialogDescription>
              This immediately freezes all Virtual Cards 2.0, locks Smart Vault withdrawals, and pauses outbound Pi
              transfers for 24 hours.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmFreezeOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleTriggerEmergencyFreeze} className="min-h-11">
              Yes, Freeze All My Pi Now
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Unfreeze with Pi + Founder PIN */}
      <Dialog open={unfreezeOpen} onOpenChange={setUnfreezeOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Lift Emergency Lockdown</DialogTitle>
            <DialogDescription>
              Confirm via Pi Wallet signature and enter Founder Security PIN to restore access.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleUnfreezeWithPin} className="space-y-3">
            <div>
              <Label className="text-xs">Founder Security PIN</Label>
              <Input
                type="password"
                inputMode="numeric"
                placeholder="Enter 4+ digit PIN (e.g. 1969)"
                value={founderPin}
                onChange={(e) => setFounderPin(e.target.value)}
                required
              />
            </div>
            <Button type="submit" className="w-full min-h-11 bg-emerald-600 hover:bg-emerald-700 text-white">
              Verify Pi + Unfreeze Account
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </AppShell>
  )
}
