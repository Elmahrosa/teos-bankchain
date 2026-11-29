"use client"

import Link from "next/link"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Wallet,
  ArrowRightLeft,
  Shield,
  Users,
  BarChart3,
  Globe2,
  Smartphone,
  Lock,
  Zap,
  FileCheck,
  DollarSign,
  Activity,
  ArrowLeft,
} from "lucide-react"

export function FeaturesView() {
  return (
    <div className="min-h-screen bg-background">
      <div className="container max-w-6xl mx-auto px-4 py-8 space-y-8">
        <div className="flex items-center justify-between">
          <Button asChild variant="ghost" size="sm">
            <Link href="/login">
              <ArrowLeft className="h-4 w-4 mr-1.5" />
              Back to Sign In
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/about">About TEOS</Link>
          </Button>
        </div>

        <div className="text-center space-y-4 py-6">
          <Badge className="bg-primary text-primary-foreground">Comprehensive Feature Set</Badge>
          <h1 className="text-4xl md:text-5xl font-bold text-balance">Everything You Need for Digital Banking</h1>
          <p className="text-lg text-muted-foreground text-balance max-w-3xl mx-auto">
            From wallet management to AI compliance monitoring, TEOS BankChain provides all the tools needed to run a
            modern, secure digital bank.
          </p>
        </div>

        <Tabs defaultValue="wallets" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2 md:grid-cols-4 h-auto gap-2">
            <TabsTrigger value="wallets" className="flex items-center gap-2">
              <Wallet className="h-4 w-4" />
              <span>Wallets</span>
            </TabsTrigger>
            <TabsTrigger value="transactions" className="flex items-center gap-2">
              <ArrowRightLeft className="h-4 w-4" />
              <span>Transactions</span>
            </TabsTrigger>
            <TabsTrigger value="compliance" className="flex items-center gap-2">
              <Shield className="h-4 w-4" />
              <span>Compliance</span>
            </TabsTrigger>
            <TabsTrigger value="enterprise" className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4" />
              <span>Enterprise</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="wallets" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Wallet className="h-5 w-5" />
                  Wallet Management
                </CardTitle>
                <CardDescription>Flexible wallet options for retail, corporate, and Pi self-custody</CardDescription>
              </CardHeader>
              <CardContent className="grid md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <h3 className="font-semibold">Custodial Wallets</h3>
                  <p className="text-sm text-muted-foreground">
                    Bank-managed wallets with multi-tier approvals, instant deposits, and reconciliation support.
                  </p>
                </div>
                <div className="space-y-1.5">
                  <h3 className="font-semibold">Non-Custodial Wallets</h3>
                  <p className="text-sm text-muted-foreground">
                    User-controlled Pi Network wallets with cryptographic public key verification.
                  </p>
                </div>
                <div className="space-y-1.5">
                  <h3 className="font-semibold">Multi-Currency Support</h3>
                  <p className="text-sm text-muted-foreground">
                    Support for EGP, USD, SAR, and Pi Network with instant FX swaps and live rate tracking.
                  </p>
                </div>
                <div className="space-y-1.5">
                  <h3 className="font-semibold">Wallet Permissions</h3>
                  <p className="text-sm text-muted-foreground">
                    Role-based access with spending limits and automated risk scoring.
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="transactions" className="grid md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Zap className="h-5 w-5 text-primary" />
                  Instant Transfers
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-1.5 text-sm text-muted-foreground">
                <p>• Real-time Pi Network transfers</p>
                <p>• Bank-to-bank instant payments</p>
                <p>• Cross-currency settlements</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <FileCheck className="h-5 w-5 text-primary" />
                  Multi-Tier Approval
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-1.5 text-sm text-muted-foreground">
                <p>• Tier 1: Operations approval</p>
                <p>• Tier 2: Compliance officer review</p>
                <p>• Tier 3: Executive authorization</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <DollarSign className="h-5 w-5 text-primary" />
                  FX &amp; Conversion
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-1.5 text-sm text-muted-foreground">
                <p>• Live FX rates from Central Bank + Pi Oracle</p>
                <p>• Instant EGP/USD/SAR/PI swaps</p>
                <p>• Transparent 0.20% treasury fee</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Activity className="h-5 w-5 text-primary" />
                  Settlement Rails
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-1.5 text-sm text-muted-foreground">
                <p>• Bank transfer networks (ISO-20022)</p>
                <p>• Agent-based cash-in/out settlements</p>
                <p>• Configurable cutoff windows</p>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="compliance" className="grid md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Shield className="h-5 w-5 text-primary" />
                  KYC/AML &amp; AI Analyst
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-1.5 text-sm text-muted-foreground">
                <p>• Real-time risk scoring (0–100)</p>
                <p>• Gemini 4 AI compliance triage</p>
                <p>• Enhanced due diligence (EDD)</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Globe2 className="h-5 w-5 text-primary" />
                  Sanctions &amp; Audit
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-1.5 text-sm text-muted-foreground">
                <p>• OFAC / EU / UN sanctions screening</p>
                <p>• Append-only audit logs with CSV/JSON export</p>
                <p>• CBE regulator report builder</p>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="enterprise" className="grid md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Users className="h-5 w-5 text-primary" />
                  Role-Based Access
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-1.5 text-sm text-muted-foreground">
                <p>• Founder, Admin, Compliance, Ops, Business, Individual &amp; Agent roles</p>
                <p>• Granular permission enforcement</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Smartphone className="h-5 w-5 text-primary" />
                  Mobile &amp; Security
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-1.5 text-sm text-muted-foreground">
                <p>• Capacitor Android &amp; iOS apps</p>
                <p>• Biometric + 2FA protection</p>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <Card className="bg-primary/5 border-primary/20">
          <CardContent className="py-8 text-center space-y-4">
            <h2 className="text-2xl font-bold">Ready to Get Started?</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Launch the interactive TEOS BankChain sandbox or contact our institutional partnerships team.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
              <Button asChild>
                <Link href="/login">Launch Interactive Demo</Link>
              </Button>
              <Button asChild variant="outline">
                <a href="mailto:ayman@teosegypt.com">Contact Sales</a>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
