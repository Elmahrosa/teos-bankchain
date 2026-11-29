"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/contexts/auth-context"
import { AppShell } from "@/components/app-shell"
import { bankingStore, useBankingStore } from "@/lib/banking-store"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { User, Bell, Shield, Database, LogOut, Building } from "lucide-react"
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
          <h1 className="text-2xl font-bold tracking-tight">Account Settings</h1>
          <p className="text-sm text-muted-foreground">Manage your profile, alerts, and security guardrails</p>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-primary flex items-center justify-center">
                <User className="w-6 h-6 text-primary-foreground" />
              </div>
              <div>
                <CardTitle>{user?.name}</CardTitle>
                <CardDescription>{user?.email}</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-1.5 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Role:</span>
              <span className="font-medium capitalize">{user?.role?.replace("_", " ")}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">User ID:</span>
              <span className="font-mono text-xs">{user?.id}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Primary Wallet:</span>
              <span className="font-mono text-xs">{user?.primaryWalletId || "wallet_egp_001"}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Bell className="w-4 h-4" />
              Notifications
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <Label htmlFor="push-notif" className="cursor-pointer">
                Push Notifications
              </Label>
              <Switch
                id="push-notif"
                checked={state.preferences.pushNotifications}
                onCheckedChange={(v) => togglePref("pushNotifications", v, "Push Notifications")}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="email-notif" className="cursor-pointer">
                Email Notifications
              </Label>
              <Switch
                id="email-notif"
                checked={state.preferences.emailNotifications}
                onCheckedChange={(v) => togglePref("emailNotifications", v, "Email Notifications")}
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
              Security
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <Label htmlFor="2fa" className="cursor-pointer">
                Two-Factor Authentication (2FA)
              </Label>
              <Switch
                id="2fa"
                checked={state.preferences.twoFactorEnabled}
                onCheckedChange={(v) => togglePref("twoFactorEnabled", v, "Two-Factor Authentication")}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="biometric" className="cursor-pointer">
                Biometric Login
              </Label>
              <Switch
                id="biometric"
                checked={state.preferences.biometricEnabled}
                onCheckedChange={(v) => togglePref("biometricEnabled", v, "Biometric Login")}
              />
            </div>
          </CardContent>
        </Card>

        {user?.role !== "individual" && (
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
              <p className="text-xs">TEOS Egypt / Elmahrosa Digital Banking Core</p>
            </div>
            <Button variant="destructive" className="w-full" onClick={handleLogout}>
              <LogOut className="w-4 h-4 mr-2" />
              Sign Out
            </Button>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  )
}
