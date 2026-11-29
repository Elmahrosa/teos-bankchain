"use client"

import type React from "react"
import { Suspense, useEffect, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import { useAuth } from "@/contexts/auth-context"
import { BiometricService, type UserRole } from "@/lib/auth"
import { getClientDeviceFingerprint } from "@/lib/quantum-crypto"
import { bankingStore } from "@/lib/banking-store"
import { isPiBrowser, isPiBrowserEnvironment, piLogin } from "@/src/pi"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { SiteFooter } from "@/components/site-footer"
import {
  Building2,
  Wallet,
  AlertCircle,
  TestTube,
  Crown,
  ShieldCheck,
  KeyRound,
  Mail,
  Lock,
  Smartphone,
  ArrowRight,
  CheckCircle2,
} from "lucide-react"

const CLIENT_DEMO_ROLES: { value: UserRole; label: string; destination: string }[] = [
  { value: "individual", label: "User (Retail Pioneer)", destination: "/client-dashboard" },
  { value: "business", label: "User (Business Merchant)", destination: "/client-dashboard" },
  { value: "agent", label: "Agent (Liquidity Partner)", destination: "/agents" },
]

function LoginFormContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { login } = useAuth()

  const initialMode = searchParams.get("mode") === "register" ? "register" : "login"
  const [mode, setMode] = useState<"login" | "register">(initialMode)
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [fullName, setFullName] = useState("")
  const [totpCode, setTotpCode] = useState("")
  const [requires2FA, setRequires2FA] = useState(false)
  const [newDeviceWarning, setNewDeviceWarning] = useState(false)
  const [deviceInfo, setDeviceInfo] = useState<{ fingerprint: string; label: string }>({
    fingerprint: "dev_web",
    label: "Web Browser",
  })

  const [error, setError] = useState("")
  const [piNotice, setPiNotice] = useState("")
  const [piUsername, setPiUsername] = useState("")
  const [demoRole, setDemoRole] = useState<UserRole>("individual")
  const [isLoading, setIsLoading] = useState(false)
  const [forgotOpen, setForgotOpen] = useState(false)
  const [forgotEmail, setForgotEmail] = useState("")
  const [forgotSent, setForgotSent] = useState(false)

  useEffect(() => {
    setMode(searchParams.get("mode") === "register" ? "register" : "login")
  }, [searchParams])

  useEffect(() => {
    const dev = getClientDeviceFingerprint()
    setDeviceInfo(dev)
    const state = bankingStore.getState()
    if (state.trustedDeviceFingerprint && state.trustedDeviceFingerprint !== dev.fingerprint) {
      setNewDeviceWarning(true)
      bankingStore.setDeviceStatus(dev.fingerprint, true)
    }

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

  const isFounderEmailAttempt = (val: string) => {
    const lower = val.trim().toLowerCase()
    return lower === "founder@teosegypt.com" || lower === "ayman@teosegypt.com" || lower.includes("founder@")
  }

  const handleGoogleLogin = async () => {
    setError("")
    if (isFounderEmailAttempt(email)) {
      setError("Founder must login with Email + Password + 2FA")
      return
    }
    setIsLoading(true)
    try {
      const targetEmail = email.trim() || "pioneer.google@teosegypt.com"
      if (isFounderEmailAttempt(targetEmail)) {
        setError("Founder must login with Email + Password + 2FA")
        return
      }
      await login(targetEmail, "", {
        piAccessToken: "google_oauth_verified",
        piUid: `google_${Date.now()}`,
        demoRole: "individual",
      })
      router.push("/client-dashboard")
    } catch (err: any) {
      setError(err?.message || "Google sign-in failed")
    } finally {
      setIsLoading(false)
    }
  }

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")

    if (isFounderEmailAttempt(email)) {
      setError("Founder must login with Email + Password + 2FA via the restricted Founder Portal (/founder-login).")
      return
    }

    if (!email.trim() || password.length < 6) {
      setError("Masukkan email yang valid dan password minimal 6 karakter.")
      return
    }

    if ((requires2FA || newDeviceWarning) && !/^\d{6}$/.test(totpCode.trim())) {
      setRequires2FA(true)
      setError("Perangkat baru terdeteksi atau 2FA aktif — masukkan kode TOTP 6 digit (contoh: 123456).")
      return
    }

    setIsLoading(true)
    try {
      const isAgent = email.toLowerCase().includes("agent")
      const chosenRole: UserRole = isAgent ? "agent" : "individual"
      await login(email.trim(), password, {
        piAccessToken: `email_${Date.now()}`,
        piUid: `usr_${Date.now()}`,
        demoRole: chosenRole,
        mfaCode: totpCode.trim() || undefined,
      })
      if (newDeviceWarning) {
        bankingStore.setDeviceStatus(deviceInfo.fingerprint, false)
      }
      router.push(chosenRole === "agent" ? "/agents" : "/client-dashboard")
    } catch (err: any) {
      setError(err?.message || "Email authentication failed")
    } finally {
      setIsLoading(false)
    }
  }

  const handlePasskeyLogin = async () => {
    setError("")
    setIsLoading(true)
    try {
      const caps = await BiometricService.checkCapabilities()
      let verified = false
      if (caps.available) {
        verified = await BiometricService.authenticate(email || "teos_pioneer")
      }
      if (!verified && caps.available) {
        setError("Passkey verification was cancelled or did not match.")
        return
      }
      await login(email.trim() || "passkey_user@teosegypt.com", "", {
        useBiometric: caps.available,
        piAccessToken: `passkey_${Date.now()}`,
        piUid: `pk_${Date.now()}`,
        demoRole: "individual",
      })
      router.push("/client-dashboard")
    } catch (err: any) {
      setError(err?.message || "Passkey login failed")
    } finally {
      setIsLoading(false)
    }
  }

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
      }

      localStorage.setItem("pi_user", JSON.stringify(piUser))
      setPiUsername(piUser.username)

      // Founder access is NEVER derived from a Pi username or wallet address.
      await login(piUser.username, "", {
        usePiBrowser: true,
        piAccessToken: piUser.accessToken,
        piUid: piUser.uid,
        demoRole: "individual",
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
      const target = CLIENT_DEMO_ROLES.find((r) => r.value === demoRole)?.destination || "/client-dashboard"
      router.push(target)
    } catch (err: any) {
      setError(err.message || "Demo login failed")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <div className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left Column: Branding & Security Layers */}
          <div className="lg:col-span-5 rounded-2xl border bg-card p-6 sm:p-8 flex flex-col justify-between space-y-6">
            <div className="space-y-5">
              <Link href="/" className="inline-flex items-center gap-2.5">
                <span className="w-11 h-11 rounded-xl bg-primary flex items-center justify-center shadow-sm">
                  <Building2 className="w-5 h-5 text-primary-foreground" />
                </span>
                <div>
                  <p className="font-bold text-lg tracking-tight">TEOS BankChain</p>
                  <p className="text-xs text-muted-foreground">Pi-Powered Global Banking</p>
                </div>
              </Link>

              <div className="space-y-2">
                <h2 className="text-2xl font-bold tracking-tight">Keamanan 3-Lapis &amp; ZK-KYC</h2>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Dilindungi enkripsi AES-256-GCM + ML-KEM-768, Passkey biometrik, verifikasi TOTP 2FA, dan GOD LOCK
                  3-arah untuk transaksi bernilai tinggi.
                </p>
              </div>

              <div className="space-y-3 pt-1 text-xs text-muted-foreground">
                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" />
                  <span>ZK-KYC Verified: Buktikan usia &gt;18 tanpa membuka nomor identitas asli</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Smartphone className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                  <span>
                    Device Check: <span className="font-mono text-foreground">{deviceInfo.label}</span>
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t flex flex-wrap gap-3 text-xs text-muted-foreground">
              <Link href="/" className="hover:text-foreground underline-offset-4 hover:underline">
                Beranda
              </Link>
              <Link href="/developers" className="hover:text-foreground underline-offset-4 hover:underline">
                Developers
              </Link>
              <Link href="/learn" className="hover:text-foreground underline-offset-4 hover:underline">
                Academy
              </Link>
              <Link href="/terms" className="hover:text-foreground underline-offset-4 hover:underline">
                Terms
              </Link>
            </div>
          </div>

          {/* Right Column: "Selamat Datang Kembali" Auth Card */}
          <Card className="lg:col-span-7 shadow-sm flex flex-col justify-center">
            <CardHeader className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-2xl">
                  {mode === "register" ? "Daftar Akun TEOS" : "Selamat Datang Kembali"}
                </CardTitle>
                <div className="flex rounded-lg border p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setMode("login")}
                    className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                      mode === "login" ? "bg-primary text-primary-foreground" : "text-muted-foreground"
                    }`}
                  >
                    Masuk
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode("register")}
                    className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                      mode === "register" ? "bg-primary text-primary-foreground" : "text-muted-foreground"
                    }`}
                  >
                    Daftar
                  </button>
                </div>
              </div>
              <CardDescription>
                Akses rekening multi-mata uang EGP, USD, SAR, &amp; Pi Network Anda
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
              {error && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              {newDeviceWarning && (
                <Alert className="border-amber-500/40 bg-amber-500/10">
                  <AlertDescription className="text-xs text-amber-900 dark:text-amber-200">
                    Perangkat baru terdeteksi ({deviceInfo.fingerprint}). Verifikasi 2FA diperlukan untuk keamanan ekstra.
                  </AlertDescription>
                </Alert>
              )}

              {piNotice && (
                <Alert className="border-amber-500/40 bg-amber-500/10">
                  <AlertDescription className="text-xs text-amber-900 dark:text-amber-200">{piNotice}</AlertDescription>
                </Alert>
              )}

              {/* Top Google Button */}
              <Button
                type="button"
                variant="outline"
                onClick={handleGoogleLogin}
                disabled={isLoading}
                className="w-full h-11 font-semibold bg-card"
              >
                <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-primary/10 text-primary font-bold text-xs mr-2">
                  G
                </span>
                Lanjutkan dengan Google
              </Button>

              {/* Divider */}
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t" />
                </div>
                <div className="relative flex justify-center text-xs">
                  <span className="bg-card px-2.5 text-muted-foreground">atau masuk dengan Email</span>
                </div>
              </div>

              {/* Email + Password Form */}
              <form onSubmit={handleEmailSubmit} className="space-y-3">
                {mode === "register" && (
                  <div className="space-y-1.5">
                    <Label htmlFor="fullName" className="text-xs">
                      Nama Lengkap
                    </Label>
                    <Input
                      id="fullName"
                      placeholder="Nama sesuai identitas / ZK-KYC"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required={mode === "register"}
                    />
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label htmlFor="email" className="text-xs">
                    Email
                  </Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="email"
                      type="email"
                      placeholder="nama@email.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="pl-9"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="password" className="text-xs">
                      Password
                    </Label>
                    <button
                      type="button"
                      onClick={() => {
                        setForgotSent(false)
                        setForgotOpen(true)
                      }}
                      className="text-xs text-primary hover:underline"
                    >
                      Lupa Password?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="password"
                      type="password"
                      placeholder="Minimal 6 karakter"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="pl-9"
                      required
                    />
                  </div>
                </div>

                {(requires2FA || newDeviceWarning) && (
                  <div className="space-y-1.5">
                    <Label htmlFor="totp" className="text-xs">
                      Kode 2FA (TOTP 6-digit)
                    </Label>
                    <Input
                      id="totp"
                      inputMode="numeric"
                      maxLength={6}
                      placeholder="123456"
                      value={totpCode}
                      onChange={(e) => setTotpCode(e.target.value)}
                    />
                  </div>
                )}

                <Button type="submit" className="w-full h-11 font-semibold" disabled={isLoading}>
                  {isLoading ? "Memverifikasi..." : mode === "register" ? "Buat Akun & Masuk" : "Masuk dengan Email"}
                </Button>
              </form>

              {/* Passkey & Pi Wallet Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handlePasskeyLogin}
                  disabled={isLoading}
                  className="h-10 text-xs font-medium"
                >
                  <KeyRound className="w-3.5 h-3.5 mr-1.5" />
                  Login dengan Passkey
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handlePiWalletLogin}
                  disabled={isLoading}
                  className="h-10 text-xs font-medium"
                >
                  <Wallet className="w-3.5 h-3.5 mr-1.5" />
                  Connect Pi Wallet {piUsername ? `(@${piUsername})` : ""}
                </Button>
              </div>

              {/* Interactive User/Agent Sandbox + Founder Portal Link */}
              <div className="space-y-2.5 rounded-xl border bg-muted/40 p-3.5">
                <div className="flex flex-col sm:flex-row gap-2">
                  <Select value={demoRole} onValueChange={(v) => setDemoRole(v as UserRole)}>
                    <SelectTrigger className="bg-background h-9 text-xs flex-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CLIENT_DEMO_ROLES.map((role) => (
                        <SelectItem key={role.value} value={role.value}>
                          {role.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button onClick={handleDemoMode} variant="secondary" size="sm" className="h-9" disabled={isLoading}>
                    <TestTube className="w-3.5 h-3.5 mr-1.5" />
                    Demo
                    <ArrowRight className="w-3 h-3 ml-1" />
                  </Button>
                  <Button asChild variant="outline" size="sm" className="h-9 bg-background">
                    <Link href="/founder-login">
                      <Crown className="w-3.5 h-3.5 mr-1.5 text-amber-500" />
                      Founder Portal
                    </Link>
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog open={forgotOpen} onOpenChange={setForgotOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Pemulihan Password (Lupa Password?)</DialogTitle>
            <DialogDescription>
              Masukkan email terdaftar Anda untuk menerima tautan pemulihan terenkripsi + verifikasi 2FA.
            </DialogDescription>
          </DialogHeader>
          {forgotSent ? (
            <div className="py-4 text-center space-y-2">
              <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
              <p className="text-sm font-medium">Instruksi pemulihan terkirim ke {forgotEmail}</p>
            </div>
          ) : (
            <div className="space-y-3 py-2">
              <Label className="text-xs">Email Terdaftar</Label>
              <Input
                type="email"
                placeholder="nama@email.com"
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
              />
              <Button
                className="w-full"
                disabled={!forgotEmail.trim()}
                onClick={() => setForgotSent(true)}
              >
                Kirim Tautan Pemulihan
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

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
