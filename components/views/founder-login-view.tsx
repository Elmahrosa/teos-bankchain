"use client"

import type React from "react"
import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Crown, Lock, User, Shield, ArrowLeft } from "lucide-react"

export function FounderLoginView() {
  const router = useRouter()
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setIsLoading(true)

    try {
      const response = await fetch("/api/auth/founder-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      })

      if (!response.ok) {
        throw new Error("Invalid credentials")
      }

      const data = await response.json()

      localStorage.setItem("teos_founder_token", data.token)
      localStorage.setItem("teos_user", JSON.stringify(data.user))
      localStorage.setItem(
        "teos_auth_token",
        JSON.stringify({
          accessToken: data.token,
          refreshToken: data.token,
          expiresAt: Date.now() + 24 * 60 * 60 * 1000,
        }),
      )

      window.location.href = data.redirectUrl || "/founder-dashboard"
    } catch {
      setError("Invalid founder credentials. Access denied.")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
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
            <CardDescription className="text-sm mt-1">Restricted executive portal — Authorized personnel only</CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <div className="space-y-2">
              <Label htmlFor="username">Username</Label>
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

            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? "Authenticating..." : "Access Founder Dashboard"}
            </Button>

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
  )
}
