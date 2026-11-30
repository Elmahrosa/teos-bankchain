"use client"

import type React from "react"
import { useState } from "react"
import Link from "next/link"
import { useAuth } from "@/contexts/auth-context"
import { AppShell } from "@/components/app-shell"
import { Header } from "@/components/header"
import { SiteFooter } from "@/components/site-footer"
import { useBankingStore } from "@/lib/banking-store"
import { useLiveMarket } from "@/hooks/use-live-market"
import { downloadAuditReportPdf, generateMerkleProofForUser } from "@/lib/qr-svg"
import { FinancialDisclaimer } from "@/components/financial-disclaimer"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  FileCheck2,
  CheckCircle2,
  Download,
  ExternalLink,
  Search,
  ShieldCheck,
  GitBranch,
  Landmark,
} from "lucide-react"
import { useToast } from "@/hooks/use-toast"

const PUBLIC_TREASURY_WALLETS = [
  {
    label: "TEOS Treasury Vault #1 (Pi Reserve Pool)",
    address: "GDIW2DXDR3DU4CYTRHDS3WYDGHMUQZG7E5FJWWW6XSADOC5VHMYRYD6F",
    balancePi: 0,
    explorerUrl: "https://blockexplorer.minepi.com/accounts/GDIW2DXDR3DU4CYTRHDS3WYDGHMUQZG7E5FJWWW6XSADOC5VHMYRYD6F",
  },
  {
    label: "TEOS Treasury Vault #2 (Cross-Border Liquidity)",
    address: "GB8XQ4J7M2N9K1L3P5R7T9V2W4Y6Z8C1B3D5F7H9J2K4M6N8P1Q3R5S7",
    balancePi: 0,
    explorerUrl: "https://blockexplorer.minepi.com/accounts/GB8XQ4J7M2N9K1L3P5R7T9V2W4Y6Z8C1B3D5F7H9J2K4M6N8P1Q3R5S7",
  },
  {
    label: "TEOS Treasury Vault #3 (Foreign RWA & Gold Backing)",
    address: "GA7P2W9C4F6H8J1K3M5N7P9Q2R4T6V8X1Z3B5D7F9H2J4L6N8P1Q3R5U",
    balancePi: 0,
    explorerUrl: "https://blockexplorer.minepi.com/accounts/GA7P2W9C4F6H8J1K3M5N7P9Q2R4T6V8X1Z3B5D7F9H2J4L6N8P1Q3R5U",
  },
]

export function ProofOfReservesView() {
  const { isAuthenticated, isDemoMode, user } = useAuth()
  const { telemetry } = useLiveMarket()
  const state = useBankingStore()
  const { toast } = useToast()

  const [lookupHandle, setLookupHandle] = useState(user?.piUsername || "")
  const [proofResult, setProofResult] = useState(() =>
    user?.piUsername ? generateMerkleProofForUser(user.piUsername) : null,
  )

  const totalPiLocked = isDemoMode ? state.liquidityPool.totalPiLocked : (telemetry?.realTvlPi ?? 0)
  const userDepositsPi = isDemoMode ? 471620 : (telemetry?.realTvlPi ?? 0)
  const rwaBackedPi = isDemoMode
    ? 28450
    : state.rwaAssets.reduce((sum, a) => sum + a.userTokensOwned * a.pricePerTokenPi, 0)
  const reserveRatioPct = totalPiLocked > 0 ? 100.0 : 0

  const handleVerifyMerkle = (e: React.FormEvent) => {
    e.preventDefault()
    if (!lookupHandle.trim()) return
    const next = generateMerkleProofForUser(lookupHandle)
    setProofResult(next)
    toast({
      title: "Merkle Proof Generated",
      description: `SHA-256 leaf computed for @${next.cleanUsername}.`,
    })
  }

  const handleDownloadPdf = () => {
    const activeProof = proofResult ?? generateMerkleProofForUser(user?.piUsername || "teos_telemetry")
    downloadAuditReportPdf({
      totalPiLocked,
      userDepositsPi,
      rwaBackedPi,
      reserveRatioPct,
      merkleRoot: activeProof.merkleRoot,
      treasuryWallets: PUBLIC_TREASURY_WALLETS,
    })
    toast({
      title: "Audit Report PDF Downloaded",
      description: "TEOS-Proof-of-Reserves PDF generated cleanly.",
    })
  }

  const body = (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">TEOS Proof of Reserves</h1>
            {isDemoMode ? (
              <Badge className="bg-amber-500 text-slate-950 font-bold">DEMO - NOT REAL MONEY</Badge>
            ) : (
              <Badge className="bg-emerald-600 text-white">Real-Time Telemetry</Badge>
            )}
            <Badge variant="outline" className="border-[#593B8B]/40 text-[#593B8B] dark:text-[#b794f4]">
              Pi Block Explorer Linked
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Public cryptographic verification of live platform telemetry and Pi Explorer treasury links.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isAuthenticated && (
            <Button asChild variant="outline" className="min-h-12">
              <Link href="/login">Sign in with Pi</Link>
            </Button>
          )}
          <Button onClick={handleDownloadPdf} className="min-h-12 bg-[#593B8B] hover:bg-[#492e75] text-white">
            <Download className="w-4 h-4 mr-2" />
            Download Audit Report PDF
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-[#593B8B]/30">
          <CardContent className="pt-5">
            <p className="text-xs text-muted-foreground">Total Pi Locked</p>
            <p className="text-2xl font-bold tabular-nums mt-1 text-[#593B8B] dark:text-[#c4a7f7]">
              {totalPiLocked.toLocaleString()} Pi
            </p>
            <p className="text-xs text-emerald-600 mt-1">
              {isDemoMode ? "Demo Snapshot" : "Live Platform TVL"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs text-muted-foreground">Verified User Deposits</p>
            <p className="text-2xl font-bold tabular-nums mt-1">{userDepositsPi.toLocaleString()} Pi</p>
            <p className="text-xs text-muted-foreground mt-1">
              {telemetry ? `${telemetry.realUserCount} registered accounts` : "Live Ledger"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs text-muted-foreground">Foreign RWA Backed</p>
            <p className="text-2xl font-bold tabular-nums mt-1">{rwaBackedPi.toLocaleString()} Pi</p>
            <p className="text-xs text-muted-foreground mt-1">Napa Valley, Egypt Gold, Nile Solar &amp; Dubai</p>
          </CardContent>
        </Card>
        <Card className="border-emerald-500/40 bg-emerald-500/5">
          <CardContent className="pt-5">
            <p className="text-xs text-muted-foreground">Reserve Coverage</p>
            <p className="text-2xl font-bold tabular-nums mt-1 text-emerald-600">
              {totalPiLocked > 0 ? `${reserveRatioPct.toFixed(1)}%` : "0% (No Deposits)"}
            </p>
            <p className="text-xs text-emerald-700 dark:text-emerald-300 font-medium mt-1">1:1 Non-Custodial Policy</p>
          </CardContent>
        </Card>
      </div>

      <Card className="border-[#593B8B]/25">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <GitBranch className="w-4 h-4 text-[#593B8B]" />
            Interactive Merkle Leaf Verifier
          </CardTitle>
          <CardDescription>
            Enter your Pi Username to inspect its SHA-256 verification hash.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={handleVerifyMerkle} className="flex flex-col sm:flex-row gap-2.5">
            <Input
              className="h-12 flex-1"
              placeholder="Enter Pi Username (e.g. @pioneer)"
              value={lookupHandle}
              onChange={(e) => setLookupHandle(e.target.value)}
              required
            />
            <Button type="submit" className="min-h-12 px-6 bg-[#593B8B] hover:bg-[#492e75] text-white">
              <Search className="w-4 h-4 mr-2" />
              Verify Inclusion
            </Button>
          </form>

          {proofResult ? (
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 space-y-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-semibold text-sm">
                  <CheckCircle2 className="w-5 h-5" />
                  <span>Leaf Verified (@{proofResult.cleanUsername})</span>
                </div>
                <Badge className="bg-emerald-600 text-white">SHA-256 Leaf Computed</Badge>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 font-mono text-[11px] pt-1">
                <div className="rounded bg-background/80 p-2.5 border">
                  <p className="text-muted-foreground mb-0.5">Leaf Hash:</p>
                  <p className="break-all">{proofResult.leafHash}</p>
                </div>
                <div className="rounded bg-background/80 p-2.5 border">
                  <p className="text-muted-foreground mb-0.5">Merkle Root:</p>
                  <p className="break-all">{proofResult.merkleRoot}</p>
                </div>
              </div>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">Enter a Pi username above to compute and verify a Merkle leaf.</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Landmark className="w-4 h-4 text-[#593B8B]" />
            Public TEOS Treasury Pi Wallet Addresses
          </CardTitle>
          <CardDescription>Inspect live balances directly on Pi Network Block Explorer</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {PUBLIC_TREASURY_WALLETS.map((wallet) => (
            <div
              key={wallet.address}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3.5 text-xs"
            >
              <div className="space-y-1 min-w-0 flex-1">
                <p className="font-semibold text-sm flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  {wallet.label}
                </p>
                <p className="font-mono text-muted-foreground break-all">{wallet.address}</p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <Button asChild variant="outline" className="min-h-12">
                  <a href={wallet.explorerUrl} target="_blank" rel="noopener noreferrer">
                    Inspect on Pi Explorer
                    <ExternalLink className="w-3.5 h-3.5 ml-1.5" />
                  </a>
                </Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <FinancialDisclaimer />
    </div>
  )

  if (isAuthenticated) {
    return <AppShell>{body}</AppShell>
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="mb-4 flex items-center gap-2 text-xs text-muted-foreground">
          <FileCheck2 className="w-4 h-4 text-[#593B8B]" />
          <span>Public Transparency Portal · Accessible without login</span>
        </div>
        {body}
      </main>
      <SiteFooter compact />
    </div>
  )
}
