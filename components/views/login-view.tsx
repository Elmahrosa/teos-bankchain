"use client"

import { Suspense, useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { useAuth } from "@/contexts/auth-context"
import { isPiBrowser, isPiBrowserEnvironment, piLogin, waitForPiReady } from "@/src/pi"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { SiteFooter } from "@/components/site-footer"
import {
  Building2,
  AlertCircle,
  ShieldCheck,
  ExternalLink,
  Copy,
  Check,
  Crown,
  Play,
} from "lucide-react"

function LoginFormContent() {
  const router = useRouter()
  const { loginWithPi, enterDemoMode, isAuthenticated, user } = useAuth()

  const [inPiBrowser, setInPiBrowser] = useState(false)
  const [error, setError] = useState("")
  const [copied, setCopied] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    waitForPiReady().then(() => setInPiBrowser(Boolean(isPiBrowser() && isPiBrowserEnvironment())))
  }, [])

  useEffect(() => {
    if (isAuthenticated && user) {
      router.replace(user.role === "founder" ? "/founder-login" : "/client-dashboard")
    }
  }, [isAuthenticated, user, router])

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // ignore clipboard restrictions
    }
  }

  const handleOpenInPiBrowser = () => {
    if (typeof window === "undefined") return
    const stripped = window.location.href.replace(/^https?:\/\//, "")
    window.location.href = `pi://${stripped}`
  }

  const handlePiWalletLogin = async () => {
    setError("")
    setIsLoading(true)

    try {
      const ready = await waitForPiReady()
      if (!ready) {
        setError(
          "Pi Browser is required for live Pi Wallet authentication. Open this link inside Pi Browser or tap Try Demo Mode below.",
        )
        return
      }

      const auth = await Promise.race([
        piLogin(),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error("Pi Browser is required for live Pi Wallet authentication. Open this link inside Pi Browser or tap Try Demo Mode below.")), 15000),
        ),
      ])
      const res = await loginWithPi({
        accessToken: auth.accessToken,
        uid: auth.user?.uid,
        username: auth.user?.username,
        walletAddress: auth.user?.wallet_address || "",
      })

      router.push(res.redirectUrl || "/client-dashboard")
    } catch (err: any) {
      setError(err?.message || "Pi Wallet authentication failed")
    } finally {
      setIsLoading(false)
    }
  }

  const handleTryDemo = () => {
    enterDemoMode()
    router.push("/client-dashboard")
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <div className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-lg space-y-4">
          {!inPiBrowser && (
            <Alert className="border-amber-500/40 bg-amber-500/10">
              <AlertCircle className="h-4 w-4 text-amber-600" />
              <AlertDescription className="space-y-2.5">
                <p className="text-xs font-medium text-amber-900 dark:text-amber-200">
                  For live Pi Wallet auth, open TEOS in Pi Browser — or explore instantly using Demo Mode below.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-8 text-xs bg-background"
                    onClick={handleOpenInPiBrowser}
                  >
                    <ExternalLink className="w-3.5 h-3.5 mr-1.5" />
                    Open in Pi Browser
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-8 text-xs bg-background"
                    onClick={handleCopyLink}
                  >
                    {copied ? <Check className="w-3.5 h-3.5 mr-1.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 mr-1.5" />}
                    {copied ? "Link Copied" : "Copy Link"}
                  </Button>
                </div>
              </AlertDescription>
            </Alert>
          )}

          <Card className="shadow-sm border-primary/20">
            <CardHeader className="space-y-4 text-center">
              <div className="mx-auto flex items-center justify-center gap-2">
                <Link href="/" className="w-12 h-12 rounded-2xl bg-primary flex items-center justify-center shadow-sm">
                  <Building2 className="w-6 h-6 text-primary-foreground" />
                </Link>
              </div>
              <div className="space-y-2">
                <Badge
                  variant="outline"
                  className="border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-xs"
                >
                  <ShieldCheck className="w-3.5 h-3.5 mr-1" />
                  Pi Network Authentication
                </Badge>
                <CardTitle className="text-2xl sm:text-3xl font-bold tracking-tight">
                  Welcome to TEOS BankChain
                </CardTitle>
                <CardDescription className="text-sm leading-relaxed">
                  Login with your Pi Network Account to continue. No Email. No Password. No Google.
                </CardDescription>
              </div>
            </CardHeader>

            <CardContent className="space-y-5">
              {error && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription className="text-xs">{error}</AlertDescription>
                </Alert>
              )}

              <Button
                type="button"
                onClick={handlePiWalletLogin}
                disabled={isLoading}
                className="w-full min-h-14 h-14 text-base font-bold rounded-xl shadow-sm bg-primary hover:bg-primary/90 text-primary-foreground"
              >
                <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-amber-400 text-[#3c2364] font-extrabold text-sm mr-3">
                  π
                </span>
                {isLoading ? "Connecting Pi Wallet..." : "Login with Pi / Connect Pi Wallet"}
              </Button>

              <div className="flex items-center gap-3">
                <div className="h-px flex-1 bg-border" />
                <span className="text-xs font-semibold text-muted-foreground uppercase">OR</span>
                <div className="h-px flex-1 bg-border" />
              </div>

              <div className="space-y-2">
                <Button
                  type="button"
                  onClick={handleTryDemo}
                  className="w-full min-h-12 text-sm font-bold rounded-xl bg-white hover:bg-slate-50 text-[#0B1A3A] border-2 border-[#0B1A3A] dark:bg-slate-900 dark:text-white dark:border-amber-400"
                >
                  <Play className="w-4 h-4 mr-2 fill-current" />
                  Try Demo as @demo_user
                </Button>
                <p className="text-[11px] text-center text-muted-foreground">
                  DEMO - NOT REAL MONEY: Uses simulated sandbox Pi balance for testing. Connect Real Pi Wallet above for live Mainnet funds.
                </p>
              </div>

              <p className="text-xs text-center text-muted-foreground leading-relaxed">
                TEOS uses Pi Network Authentication as required by Pi Core Team.
              </p>

              <div className="border-t pt-4 text-center space-y-2">
                <p className="text-xs text-muted-foreground">
                  Don&apos;t have Pi?{" "}
                  <a
                    href="https://minepi.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-primary hover:underline inline-flex items-center gap-1"
                  >
                    Download Pi Network App
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </p>

                <div className="flex flex-wrap items-center justify-center gap-4 pt-2 text-xs text-muted-foreground">
                  <Link href="/" className="hover:text-foreground underline-offset-4 hover:underline">
                    Home
                  </Link>
                  <Link href="/whitepaper" className="hover:text-foreground underline-offset-4 hover:underline">
                    Whitepaper
                  </Link>
                  <Link href="/terms" className="hover:text-foreground underline-offset-4 hover:underline">
                    Terms
                  </Link>
                  <Link href="/privacy" className="hover:text-foreground underline-offset-4 hover:underline">
                    Privacy
                  </Link>
                  <Link
                    href="/founder-login"
                    className="hover:text-foreground inline-flex items-center gap-1 underline-offset-4 hover:underline"
                  >
                    <Crown className="w-3 h-3 text-amber-500" />
                    Founder Unlock
                  </Link>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <SiteFooter compact />
    </div>
  )
}

export function LoginView() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background flex items-center justify-center">
          <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  )
}
