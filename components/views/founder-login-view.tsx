"use client"

import type React from "react"
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { getClientDeviceFingerprint } from "@/lib/quantum-crypto"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { SiteFooter } from "@/components/site-footer"
import { Crown, Lock, User, Shield, ArrowLeft, Smartphone, KeyRound } from "lucide-react"

export function FounderLoginView() {
  const router = useRouter()
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [totpCode, setTotpCode] = useState("")
  const [deviceFp, setDeviceFp] = useState("dev_terminal")
  const [error, setError] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    setDeviceFp(getClientDeviceFingerprint().fingerprint)
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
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
        body: JSON.stringify({ username, password, totpCode: totpCode.trim() || undefined }),
      })

      if (!response.ok) {
        const body = await response.json().catch(() => ({}))
        throw new Error(body.error || "Invalid credentials")
      }

      // The signed httpOnly cookie set by the API is the ONLY founder session.
      const data = await response.json()
      window.location.href = data.redirectUrl || "/founder-dashboard"
    } catch (err: any) {
      setError(err?.message || "Invalid founder credentials. Access denied.")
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
                Founder Access
              </CardTitle>
              <CardDescription className="text-sm mt-1">
                Email/Username + Password + 2FA + Device Whitelist · Cookie-Verified
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              <div className="rounded-lg border bg-muted/40 px-3 py-2 flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <Smartphone className="w-3.5 h-3.5 text-emerald-600" />
                  Device Whitelist Check
                </span>
                <span className="font-mono font-medium">{deviceFp}</span>
              </div>

              <div className="space-y-2">
                <Label htmlFor="username">Username / Founder Email</Label>
                <div className="relative">
                  <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="username"
                    type="text"
                    placeholder="Founder username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="pl-10"
                    required
                    autoComplete="username"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="password"
                    type="password"
                    placeholder="Enter founder password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-10"
                    required
                    autoComplete="current-password"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="totpCode">2FA (TOTP) Code</Label>
                <div className="relative">
                  <KeyRound className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="totpCode"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="6-digit TOTP (if configured)"
                    value={totpCode}
                    onChange={(e) => setTotpCode(e.target.value)}
                    className="pl-10 font-mono"
                    autoComplete="one-time-code"
                  />
                </div>
              </div>

              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? "Authenticating..." : "Access Founder Dashboard"}
              </Button>

              <p className="text-[11px] text-center text-muted-foreground">
                Founder cannot login via Google Auth alone. Signed httpOnly session required.
              </p>

              <div className="flex items-center justify-between pt-4 border-t text-sm">
                <Link href="/login" className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground">
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back to user login
                </Link>
                <button
                  type="button"
                  onClick={() => router.push("/about")}
                  className="text-muted-foreground hover:text-foreground"
                >
                  About TEOS
                </button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
      <SiteFooter compact />
    </div>
  )
}
