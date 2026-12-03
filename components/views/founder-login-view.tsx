"use client"

import type React from "react"
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { useAuth } from "@/contexts/auth-context"
import { getClientDeviceFingerprint } from "@/lib/quantum-crypto"
import { isPiBrowser, isPiBrowserEnvironment, piLogin, piPay } from "@/src/pi"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { SiteFooter } from "@/components/site-footer"
import { Crown, Shield, ArrowLeft, Smartphone, KeyRound, Wallet, Coins } from "lucide-react"

export function FounderLoginView() {
  const router = useRouter()
  const { user, loginWithPi, isLoading: authLoading } = useAuth()

  const [pin, setPin] = useState("")
  const [pinConfigured, setPinConfigured] = useState(true)
  const [isFounderPi, setIsFounderPi] = useState<boolean | null>(null)
  const [deviceFp, setDeviceFp] = useState("dev_terminal")
  const [error, setError] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    setDeviceFp(getClientDeviceFingerprint().fingerprint)
  }, [])

  const inspectFounderPiStatus = async () => {
    try {
      const res = await fetch("/api/auth/founder-login", { cache: "no-store" })
      if (!res.ok) return
      const data = await res.json()
      setPinConfigured(Boolean(data.pinConfigured))
      if (data.piAuthenticated && !data.isFounderIdentity) {
        await fetch("/api/audit/unauthorized", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ path: "/founder-dashboard" }),
        }).catch(() => {})
        router.replace("/client-dashboard")
        return
      }
      setIsFounderPi(Boolean(data.isFounderIdentity))
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    if (!authLoading) {
      inspectFounderPiStatus()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, user?.piUid])

  const handleConnectFounderPi = async () => {
    setError("")
    setIsLoading(true)
    try {
      if (!isPiBrowser() || !isPiBrowserEnvironment()) {
        setError("Open TEOS inside Pi Browser to authenticate your Founder Pi identity.")
        return
      }
      const auth = await piLogin()
      await loginWithPi({
        accessToken: auth.accessToken,
        uid: auth.user?.uid,
        username: auth.user?.username,
        walletAddress: auth.user?.wallet_address || "",
      })
      await inspectFounderPiStatus()
    } catch (err: any) {
      setError(err?.message || "Pi authentication failed")
    } finally {
      setIsLoading(false)
    }
  }

  const handleUnlockPin = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setIsLoading(true)

    try {
      const response = await fetch("/api/auth/founder-login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-device-fingerprint": deviceFp,
        },
        body: JSON.stringify({
          method: "pin",
          pin: pin.trim(),
        }),
      })

      const data = await response.json().catch(() => ({}))
      if (response.status === 403) {
        router.replace(data.redirectUrl || "/client-dashboard")
        return
      }
      if (!response.ok) {
        throw new Error(data.error || "Invalid Founder PIN")
      }

      window.location.href = data.redirectUrl || "/founder-dashboard"
    } catch (err: any) {
      setError(err?.message || "Founder verification failed. Access denied.")
    } finally {
      setIsLoading(false)
    }
  }

  const handleUnlockWithPiTx = async () => {
    setError("")
    setIsLoading(true)
    try {
      if (!isPiBrowser() || !isPiBrowserEnvironment()) {
        setError("0.001 Pi transaction confirmation requires Pi Browser.")
        return
      }
      const txResult: any = await piPay(0.001, "TEOS Founder 2FA Verification", { purpose: "founder_2fa" })
      const response = await fetch("/api/auth/founder-login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-device-fingerprint": deviceFp,
        },
        body: JSON.stringify({
          method: "pi_tx",
          paymentId: txResult?.paymentId,
          txid: txResult?.txid,
        }),
      })

      const data = await response.json().catch(() => ({}))
      if (response.status === 403) {
        router.replace(data.redirectUrl || "/client-dashboard")
        return
      }
      if (!response.ok) {
        throw new Error(data.error || "Pi 2FA confirmation failed")
      }

      window.location.href = data.redirectUrl || "/founder-dashboard"
    } catch (err: any) {
      setError(err?.message || "0.001 Pi 2FA verification failed")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <div className="flex-1 flex items-center justify-center p-4">
        <Card className="w-full max-w-md shadow-sm border-primary/20">
          <CardHeader className="space-y-4 text-center">
            <div className="mx-auto w-14 h-14 bg-gradient-to-br from-amber-500 to-amber-600 rounded-2xl flex items-center justify-center shadow-sm">
              <Crown className="w-7 h-7 text-white" />
            </div>
            <div>
              <CardTitle className="text-2xl flex items-center justify-center gap-2">
                <Shield className="w-5 h-5 text-primary" />
                Founder Pi Verification
              </CardTitle>
              <CardDescription className="text-sm mt-1">
                Pi Wallet Identity + 6-Digit Founder PIN or 0.001 Pi 2FA Confirmation
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {error && (
              <Alert variant="destructive">
                <AlertDescription className="text-xs">{error}</AlertDescription>
              </Alert>
            )}

            <div className="rounded-lg border bg-muted/40 px-3 py-2 flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 text-muted-foreground">
                <Smartphone className="w-3.5 h-3.5 text-emerald-600" />
                Device Fingerprint
              </span>
              <span className="font-mono font-medium">{deviceFp}</span>
            </div>

            {!user ? (
              <div className="space-y-3">
                <p className="text-xs text-muted-foreground text-center">
                  Step 1: Authenticate with your Founder Pi Network account. Email, password, and external OAuth are
                  permanently disabled.
                </p>
                <Button
                  type="button"
                  onClick={handleConnectFounderPi}
                  disabled={isLoading}
                  className="w-full h-12 font-semibold bg-primary hover:bg-primary/90 text-primary-foreground"
                >
                  <Wallet className="w-4 h-4 mr-2" />
                  {isLoading ? "Connecting Pi Wallet..." : "Connect Founder Pi Wallet"}
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="rounded-lg border border-primary/20 bg-primary/5 p-3 text-xs space-y-1">
                  <p className="text-muted-foreground">Connected Pi Pioneer:</p>
                  <p className="font-semibold text-sm">@{user.piUsername}</p>
                  <p className="font-mono text-[11px] text-muted-foreground truncate">{user.piWalletAddress}</p>
                </div>

                {isFounderPi !== false && (
                  <Tabs defaultValue="pin">
                    <TabsList className="grid grid-cols-2 w-full">
                      <TabsTrigger value="pin">Founder PIN (6-Digit)</TabsTrigger>
                      <TabsTrigger value="pi_tx">0.001 Pi Tx 2FA</TabsTrigger>
                    </TabsList>

                    <TabsContent value="pin" className="pt-3">
                      <form onSubmit={handleUnlockPin} className="space-y-3">
                        <div className="space-y-1.5">
                          <Label htmlFor="founder-pin">Enter 6-Digit Founder PIN</Label>
                          <div className="relative">
                            <KeyRound className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                            <Input
                              id="founder-pin"
                              type="password"
                              inputMode="numeric"
                              maxLength={6}
                              pattern="\d{6}"
                              placeholder="••••••"
                              value={pin}
                              onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
                              className="pl-10 font-mono tracking-widest"
                              required
                            />
                          </div>
                          {!pinConfigured && (
                            <p className="text-xs text-muted-foreground">
                              Founder PIN access is not configured on this server. Ask an administrator to set FOUNDER_PIN_HASH.
                            </p>
                          )}
                        </div>
                        <Button type="submit" className="w-full" disabled={isLoading || pin.length !== 6}>
                          {isLoading ? "Verifying..." : "Unlock Founder Dashboard"}
                        </Button>
                      </form>
                    </TabsContent>

                    <TabsContent value="pi_tx" className="pt-3 space-y-3">
                      <p className="text-xs text-muted-foreground">
                        Sign a 0.001 Pi mainnet verification micro-transaction in Pi Browser to confirm Founder wallet
                        custody.
                      </p>
                      <Button
                        type="button"
                        onClick={handleUnlockWithPiTx}
                        disabled={isLoading}
                        className="w-full"
                      >
                        <Coins className="w-4 h-4 mr-2" />
                        {isLoading ? "Waiting for Pi Wallet..." : "Approve 0.001 Pi Confirmation"}
                      </Button>
                    </TabsContent>
                  </Tabs>
                )}
              </div>
            )}

            <div className="flex items-center justify-between pt-4 border-t text-sm">
              <Link href="/login" className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground">
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to Pi Login
              </Link>
              <Link href="/whitepaper" className="text-muted-foreground hover:text-foreground">
                Whitepaper
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
      <SiteFooter compact />
    </div>
  )
}
