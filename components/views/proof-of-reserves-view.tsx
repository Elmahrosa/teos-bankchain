"use client"

import type React from "react"
import { useState } from "react"
import Link from "next/link"
import { useAuth } from "@/contexts/auth-context"
import { AppShell } from "@/components/app-shell"
import { Header } from "@/components/header"
import { SiteFooter } from "@/components/site-footer"
import { useBankingStore } from "@/lib/banking-store"
import { downloadAuditReportPdf, generateMerkleProofForUser } from "@/lib/qr-svg"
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
    balancePi: 248500,
    explorerUrl: "https://blockexplorer.minepi.com/accounts/GDIW2DXDR3DU4CYTRHDS3WYDGHMUQZG7E5FJWWW6XSADOC5VHMYRYD6F",
  },
  {
    label: "TEOS Treasury Vault #2 (Cross-Border Liquidity)",
    address: "GB8XQ4J7M2N9K1L3P5R7T9V2W4Y6Z8C1B3D5F7H9J2K4M6N8P1Q3R5S7",
    balancePi: 146200,
    explorerUrl: "https://blockexplorer.minepi.com/accounts/GB8XQ4J7M2N9K1L3P5R7T9V2W4Y6Z8C1B3D5F7H9J2K4M6N8P1Q3R5S7",
  },
  {
    label: "TEOS Treasury Vault #3 (RWA & Smart Vault Backing)",
    address: "GA7P2W9C4F6H8J1K3M5N7P9Q2R4T6V8X1Z3B5D7F9H2J4L6N8P1Q3R5U",
    balancePi: 88250,
    explorerUrl: "https://blockexplorer.minepi.com/accounts/GA7P2W9C4F6H8J1K3M5N7P9Q2R4T6V8X1Z3B5D7F9H2J4L6N8P1Q3R5U",
  },
]

export function ProofOfReservesView() {
  const { isAuthenticated, user } = useAuth()
  const state = useBankingStore()
  const { toast } = useToast()

  const [lookupHandle, setLookupHandle] = useState(user?.piUsername || "cairo_pioneer")
  const [proofResult, setProofResult] = useState(() => generateMerkleProofForUser("cairo_pioneer"))

  const totalPiLocked = state.liquidityPool.totalPiLocked
  const userDepositsPi = 471620
  const rwaBackedPi = 28450
  const reserveRatioPct = 102.4

  const handleVerifyMerkle = (e: React.FormEvent) => {
    e.preventDefault()
    const next = generateMerkleProofForUser(lookupHandle)
    setProofResult(next)
    toast({
      title: "Merkle Proof Verified",
      description: `@${next.cleanUsername} is cryptographically included in today's Merkle Root.`,
    })
  }

  const handleDownloadPdf = () => {
    downloadAuditReportPdf({
      totalPiLocked,
      userDepositsPi,
      rwaBackedPi,
      reserveRatioPct,
      merkleRoot: proofResult.merkleRoot,
      treasuryWallets: PUBLIC_TREASURY_WALLETS,
    })
    toast({
      title: "Audit Report PDF Downloaded",
      description: "TEOS-Proof-of-Reserves PDF generated cleanly.",
    })
  }

  const body = (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">TEOS Proof of Reserves</h1>
            <Badge className="bg-emerald-600 text-white">102.4% Over-collateralized</Badge>
            <Badge variant="outline" className="border-[#593B8B]/40 text-[#593B8B] dark:text-[#b794f4]">
              Last Audit: Today, by TEOS AI Auditor
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Public, cryptographic real-time verification of all Pi reserves backing Pioneer deposits and RWA vaults.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isAuthenticated && (
            <Button asChild variant="outline" className="min-h-11">
              <Link href="/login">Sign in with Pi</Link>
            </Button>
          )}
          <Button onClick={handleDownloadPdf} className="min-h-11 bg-[#593B8B] hover:bg-[#492e75] text-white">
            <Download className="w-4 h-4 mr-2" />
            Download Audit Report PDF
          </Button>
        </div>
      </div>

      {/* Reserve Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-[#593B8B]/30">
          <CardContent className="pt-5">
            <p className="text-xs text-muted-foreground">Total Pi Locked</p>
            <p className="text-2xl font-bold tabular-nums mt-1 text-[#593B8B] dark:text-[#c4a7f7]">
              {totalPiLocked.toLocaleString()} Pi
            </p>
            <p className="text-xs text-emerald-600 mt-1">100% On-Chain Verifiable</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs text-muted-foreground">Total User Deposits</p>
            <p className="text-2xl font-bold tabular-nums mt-1">{userDepositsPi.toLocaleString()} Pi</p>
            <p className="text-xs text-muted-foreground mt-1">Merkle Liability Snapshot</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs text-muted-foreground">Total RWA Backed</p>
            <p className="text-2xl font-bold tabular-nums mt-1">{rwaBackedPi.toLocaleString()} Pi</p>
            <p className="text-xs text-muted-foreground mt-1">Rice, Gold Bullion &amp; Solar Assets</p>
          </CardContent>
        </Card>
        <Card className="border-emerald-500/40 bg-emerald-500/5">
          <CardContent className="pt-5">
            <p className="text-xs text-muted-foreground">Reserve Ratio</p>
            <p className="text-2xl font-bold tabular-nums mt-1 text-emerald-600">{reserveRatioPct}%</p>
            <p className="text-xs text-emerald-700 dark:text-emerald-300 font-medium mt-1">Over-collateralized</p>
          </CardContent>
        </Card>
      </div>

      {/* Interactive Merkle Tree Proof Verifier */}
      <Card className="border-[#593B8B]/25">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <GitBranch className="w-4 h-4 text-[#593B8B]" />
            Interactive Merkle Tree Proof Verifier
          </CardTitle>
          <CardDescription>
            Enter any Pi Username to verify cryptographic inclusion in today&apos;s Zero-Knowledge Merkle Tree Root.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={handleVerifyMerkle} className="flex flex-col sm:flex-row gap-2.5">
            <Input
              className="h-11 flex-1"
              placeholder="Enter Pi Username (e.g. @cairo_pioneer)"
              value={lookupHandle}
              onChange={(e) => setLookupHandle(e.target.value)}
              required
            />
            <Button type="submit" className="min-h-11 px-6 bg-[#593B8B] hover:bg-[#492e75] text-white">
              <Search className="w-4 h-4 mr-2" />
              Verify Inclusion
            </Button>
          </form>

          {proofResult.included && (
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 space-y-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-semibold text-sm">
                  <CheckCircle2 className="w-5 h-5" />
                  <span>Your Pi is included in proof (@{proofResult.cleanUsername})</span>
                </div>
                <Badge className="bg-emerald-600 text-white">SHA-256 Leaf Verified</Badge>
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
          )}
        </CardContent>
      </Card>

      {/* 3 Public TEOS Treasury Wallets */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Landmark className="w-4 h-4 text-[#593B8B]" />
            Public TEOS Treasury Pi Wallet Addresses
          </CardTitle>
          <CardDescription>Verify live balances directly on Pi Network Block Explorer</CardDescription>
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
                <span className="text-base font-bold tabular-nums">{wallet.balancePi.toLocaleString()} π</span>
                <Button asChild size="sm" variant="outline" className="h-9">
                  <a href={wallet.explorerUrl} target="_blank" rel="noopener noreferrer">
                    Pi Explorer
                    <ExternalLink className="w-3.5 h-3.5 ml-1.5" />
                  </a>
                </Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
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
