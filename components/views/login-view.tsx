"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { useAuth } from "@/contexts/auth-context"
import type { UserRole } from "@/lib/auth"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Building2, Wallet, AlertCircle, TestTube, Crown, ShieldCheck, Globe, ArrowRight } from "lucide-react"
import { isPiBrowser, isPiBrowserEnvironment, piLogin } from "@/src/pi"
import { ContactBadge } from "@/components/contact-badge"

const DEMO_ROLES: { value: UserRole; label: string; destination: string }[] = [
  { value: "individual", label: "Retail Client (Individual)", destination: "/client-dashboard" },
  { value: "business", label: "Corporate Client (Business)", destination: "/client-dashboard" },
  { value: "operations", label: "Operations Officer (Tier 1)", destination: "/dashboard" },
  { value: "compliance_officer", label: "Compliance Officer (Tier 2)", destination: "/dashboard" },
  { value: "bank_admin", label: "Bank Administrator (Tier 3)", destination: "/founder-dashboard" },
]

export function LoginView() {
  const [error, setError] = useState("")
  const [piNotice, setPiNotice] = useState("")
  const [piUsername, setPiUsername] = useState("")
  const [demoRole, setDemoRole] = useState<UserRole>("individual")
  const [isLoading, setIsLoading] = useState(false)

  const { login } = useAuth()
  const router = useRouter()

  useEffect(() => {
    try {
      const saved = localStorage.getItem("pi_user")
      if (saved) {
        const parsed = JSON.parse(saved)
        if (parsed?.username) setPiUsername(parsed.username)
      }
    } catch {
      localStorage.removeItem("pi_user")
    }
  }, [])

  const handlePiWalletLogin = async () => {
    setError("")
    setPiNotice("")
    setIsLoading(true)

    try {
      if (!isPiBrowser() || !isPiBrowserEnvironment()) {
        setPiNotice("Pi SDK not ready. Open inside Pi Browser or launch an instant Demo session below.")
        return
      }

      const auth = await piLogin()
      const piUser = {
        uid: auth.user.uid,
        username: auth.user.username,
        accessToken: auth.accessToken,
        walletAddress: (auth.user as { walletAddress?: string }).walletAddress,
      }

      localStorage.setItem("pi_user", JSON.stringify(piUser))
      setPiUsername(piUser.username)

      const founderWalletAddress = "GDIW2DXDR3DU4CYTRHDS3WYDGHMUQZG7E5FJWWW6XSADOC5VHMYRYD6F"
      const isFounder =
        piUser.username.toLowerCase() === "aasm1969" || piUser.walletAddress === founderWalletAddress

      if (isFounder) {
        localStorage.setItem("teos_founder_token", piUser.accessToken)
        localStorage.setItem(
          "teos_user",
          JSON.stringify({
            id: piUser.uid,
            email: `${piUser.username}@pi.network`,
            name: piUser.username,
            role: "founder",
            permissions: ["*"],
            approvalTier: 3,
            walletId: "wallet_egp_001",
            walletIds: ["wallet_egp_001", "wallet_pi_001"],
            primaryWalletId: "wallet_egp_001",
          }),
        )
        localStorage.setItem(
          "teos_auth_token",
          JSON.stringify({
            accessToken: piUser.accessToken,
            refreshToken: piUser.accessToken,
            expiresAt: Date.now() + 24 * 60 * 60 * 1000,
          }),
        )
        router.push("/founder-dashboard")
        return
      }

      await login(piUser.username, "", {
        usePiBrowser: true,
        piAccessToken: piUser.accessToken,
        piUid: piUser.uid,
      })

      router.push("/client-dashboard")
    } catch (err: any) {
      setError(err.message || "Pi Wallet authentication failed")
    } finally {
      setIsLoading(false)
    }
  }

  const handleDemoMode = async () => {
    setError("")
    setIsLoading(true)

    try {
      await login("demo_user", "", {
        usePiBrowser: false,
        piAccessToken: "demo_token",
        piUid: "demo_uid",
        demoRole,
      })

      const target = DEMO_ROLES.find((r) => r.value === demoRole)?.destination || "/client-dashboard"
      router.push(target)
    } catch (err: any) {
      setError(err.message || "Demo login failed")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Brand & Value Proposition */}
        <div className="lg:col-span-5 rounded-2xl border bg-card p-6 sm:p-8 flex flex-col justify-between space-y-6">
          <div className="space-y-5">
            <div className="inline-flex items-center gap-2.5">
              <span className="w-11 h-11 rounded-xl bg-primary flex items-center justify-center shadow-sm">
                <Building2 className="w-5 h-5 text-primary-foreground" />
              </span>
              <div>
                <p className="font-bold text-lg tracking-tight">TEOS BankChain</p>
                <p className="text-xs text-muted-foreground">Egypt &amp; MENA Digital Banking</p>
              </div>
            </div>

            <div className="space-y-2">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                Compliant banking built on Pi Network
              </h1>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Multi-currency treasury, instant EGP/USD/SAR/PI swaps, ISO-20022 settlement rails, and AI-assisted
                AML compliance monitoring.
              </p>
            </div>

            <div className="space-y-3 pt-2">
              <div className="flex items-start gap-3 text-sm">
                <ShieldCheck className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" />
                <span>OFAC / EU / UN sanctions &amp; tiered KYC approval workflows</span>
              </div>
              <div className="flex items-start gap-3 text-sm">
                <Globe className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                <span>Live Central Bank FX + Pi Oracle cross-border liquidity</span>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t space-y-3">
            <ContactBadge variant="compact" />
            <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
              <Link href="/about" className="hover:text-foreground underline-offset-4 hover:underline">
                About
              </Link>
              <Link href="/features" className="hover:text-foreground underline-offset-4 hover:underline">
                Features
              </Link>
              <Link href="/terms" className="hover:text-foreground underline-offset-4 hover:underline">
                Terms
              </Link>
              <Link href="/privacy" className="hover:text-foreground underline-offset-4 hover:underline">
                Privacy
              </Link>
            </div>
          </div>
        </div>

        {/* Authentication Card */}
        <Card className="lg:col-span-7 shadow-sm flex flex-col justify-center">
          <CardHeader className="space-y-2">
            <CardTitle className="text-xl">Sign in to TEOS BankChain</CardTitle>
            <CardDescription>Connect your Pi Wallet or launch an interactive workspace role</CardDescription>
          </CardHeader>

          <CardContent className="space-y-5">
            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {piNotice && (
              <Alert className="border-amber-500/40 bg-amber-500/10">
                <AlertDescription className="text-xs text-amber-900 dark:text-amber-200">
                  {piNotice}
                </AlertDescription>
              </Alert>
            )}

            <Button onClick={handlePiWalletLogin} className="w-full h-11 text-sm font-semibold" disabled={isLoading}>
              <Wallet className="w-4 h-4 mr-2" />
              {isLoading ? "Connecting..." : "Connect Pi Wallet"}
            </Button>

            {piUsername && (
              <p className="text-xs text-center text-muted-foreground" role="status">
                Detected Pi user: <span className="font-semibold text-foreground">@{piUsername}</span>
              </p>
            )}

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-card px-2 text-muted-foreground">Interactive Sandbox</span>
              </div>
            </div>

            <div className="space-y-3 rounded-xl border bg-muted/40 p-4">
              <div className="space-y-1.5">
                <Label htmlFor="demo-role" className="text-xs font-medium">
                  Select Demo Role
                </Label>
                <Select value={demoRole} onValueChange={(v) => setDemoRole(v as UserRole)}>
                  <SelectTrigger id="demo-role" className="bg-background">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {DEMO_ROLES.map((role) => (
                      <SelectItem key={role.value} value={role.value}>
                        {role.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <Button onClick={handleDemoMode} variant="secondary" className="h-10 w-full" disabled={isLoading}>
                  <TestTube className="w-4 h-4 mr-2" />
                  Launch Demo
                  <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
                </Button>

                <Button asChild variant="outline" className="h-10 w-full bg-background">
                  <Link href="/founder-login">
                    <Crown className="w-4 h-4 mr-2 text-amber-500" />
                    Founder Portal
                  </Link>
                </Button>
              </div>
            </div>

            <p className="text-[11px] text-center text-muted-foreground">
              KYC/AML Compliant · ISO-20022 Certified · Pi Mainnet Pending Verification
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
