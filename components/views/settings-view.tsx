"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/contexts/auth-context"
import { AppShell } from "@/components/app-shell"
import { bankingStore, useBankingStore } from "@/lib/banking-store"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { User, Bell, Shield, Database, LogOut, Building, CheckCircle2, ExternalLink } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

export function SettingsView() {
  const { isAuthenticated, isLoading, user, logout } = useAuth()
  const router = useRouter()
  const { toast } = useToast()
  const state = useBankingStore()

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/login")
    }
  }, [isAuthenticated, isLoading, router])

  const togglePref = (key: keyof typeof state.preferences, value: boolean, label: string) => {
    bankingStore.updatePreferences({ [key]: value })
    toast({
      title: "Preference Saved",
      description: `${label} ${value ? "enabled" : "disabled"}.`,
    })
  }

  const handleLogout = async () => {
    await logout()
    router.push("/login")
  }

  if (isLoading || !isAuthenticated) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    )
  }

  return (
    <AppShell>
      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Pi Account Settings</h1>
          <p className="text-sm text-muted-foreground">
            Manage your Pi Network identity, Pi KYC status, and in-app / Pi Push notifications
          </p>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-primary flex items-center justify-center">
                  <User className="w-6 h-6 text-primary-foreground" />
                </div>
                <div>
                  <CardTitle>@{user?.piUsername}</CardTitle>
                  <CardDescription className="font-mono text-xs">{user?.piWalletAddress}</CardDescription>
                </div>
              </div>
              <Badge
                className={
                  user?.kycStatus === "verified"
                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                    : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                }
              >
                <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                {user?.kycStatus === "verified" ? "KYC Status: Verified via Pi Network" : "Pi KYC Pending"}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Role:</span>
              <span className="font-medium capitalize">{user?.role?.replace("_", " ")}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Pi UID:</span>
              <span className="font-mono text-xs">{user?.piUid}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Pi Wallet Address:</span>
              <span className="font-mono text-xs">{user?.piWalletAddress}</span>
            </div>
            {user?.kycStatus !== "verified" && (
              <div className="pt-2">
                <Button asChild size="sm" variant="outline" className="w-full">
                  <a href="https://minepi.com" target="_blank" rel="noopener noreferrer">
                    Complete Pi KYC in Pi App
                    <ExternalLink className="w-3.5 h-3.5 ml-1.5" />
                  </a>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Bell className="w-4 h-4" />
              In-App &amp; Pi Push Notifications
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <Label htmlFor="push-notif" className="cursor-pointer">
                In-App Real-Time Alerts
              </Label>
              <Switch
                id="push-notif"
                checked={state.preferences.pushNotifications}
                onCheckedChange={(v) => togglePref("pushNotifications", v, "In-App Alerts")}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="pi-push-notif" className="cursor-pointer">
                Pi Push Notifications
              </Label>
              <Switch
                id="pi-push-notif"
                checked={state.preferences.piPushNotifications}
                onCheckedChange={(v) => togglePref("piPushNotifications", v, "Pi Push Notifications")}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="txn-alerts" className="cursor-pointer">
                Transaction Alerts
              </Label>
              <Switch
                id="txn-alerts"
                checked={state.preferences.transactionAlerts}
                onCheckedChange={(v) => togglePref("transactionAlerts", v, "Transaction Alerts")}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Shield className="w-4 h-4" />
              Pi Security &amp; Vault Protection
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <Label htmlFor="2fa" className="cursor-pointer">
                Pi 2FA Wallet Confirmation
              </Label>
              <Switch
                id="2fa"
                checked={state.preferences.twoFactorEnabled}
                onCheckedChange={(v) => togglePref("twoFactorEnabled", v, "Pi 2FA Wallet Confirmation")}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="biometric" className="cursor-pointer">
                Device Biometric Unlock
              </Label>
              <Switch
                id="biometric"
                checked={state.preferences.biometricEnabled}
                onCheckedChange={(v) => togglePref("biometricEnabled", v, "Device Biometric Unlock")}
              />
            </div>
          </CardContent>
        </Card>

        {user?.role !== "individual" && user?.role !== "user" && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Database className="w-4 h-4" />
                Operations Quick Access
              </CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <Button variant="outline" className="justify-start" onClick={() => router.push("/settlement")}>
                Settlement Rails
              </Button>
              <Button variant="outline" className="justify-start" onClick={() => router.push("/agents")}>
                Agent Network
              </Button>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardContent className="pt-6 text-center space-y-3">
            <div className="flex items-center justify-center gap-2 text-muted-foreground">
              <Building className="w-4 h-4" />
              <p className="text-xs">TEOS BankChain · Pi Ecosystem Identity Layer</p>
            </div>
            <Button variant="destructive" className="w-full" onClick={handleLogout}>
              <LogOut className="w-4 h-4 mr-2" />
              Disconnect Pi Wallet
            </Button>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  )
}
