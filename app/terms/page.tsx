import Link from "next/link"
import { Button } from "@/components/ui/button"
import { ArrowLeft } from "lucide-react"

import { SiteFooter } from "@/components/site-footer"

// Existing sections preserved below:
export default function TermsPage() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <div className="container max-w-4xl mx-auto py-12 px-4 flex-1">
        <Link href="/login">
          <Button variant="ghost" className="mb-6">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Login
          </Button>
        </Link>

        <div className="prose prose-slate dark:prose-invert max-w-none">
          <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 mb-8 not-prose">
            <p className="text-sm font-semibold text-amber-900 dark:text-amber-200">Regulatory &amp; Pi Network Notice</p>
            <p className="text-sm text-amber-900/90 dark:text-amber-100 mt-1">
              Pi is not a security. TEOS is a technology platform, not a licensed bank. All Pi transactions are subject to Pi Network Terms.
            </p>
          </div>

          <h1 className="text-4xl font-bold mb-2">Terms of Service, AML Policy &amp; Risk Disclosure</h1>
          <p className="text-muted-foreground mb-8">Effective Date: November 29, 2026 | Version 2.3</p>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">1. Acceptance of Terms</h2>
            <p>
              By accessing or using TEOS BankChain (&quot;Platform&quot;), you agree to be bound by these Terms of Service. TEOS
              BankChain is a digital financial technology platform built on Pi Network that bridges payment rails across
              Egypt, Saudi Arabia, Indonesia, and MENA corridors.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">2. Eligibility, Pi Auth Only &amp; Pi Network KYC</h2>
            <p className="mb-3">
              We do NOT collect Google data, Email addresses, or passwords. We only store Pi UID, Pi Username, Pi
              Wallet Address as provided by Pi Network with user consent. To use TEOS BankChain, you must:
            </p>
            <ul className="list-disc pl-6 space-y-2">
              <li>Authenticate exclusively via Pi Network SDK inside Pi Browser (no email/password or Google accounts)</li>
              <li>Verify KYC via Pi Network KYC alongside privacy-preserving Zero-Knowledge Proof KYC (ZK-KYC)</li>
              <li>Be at least 18 years old</li>
              <li>Comply with Central Bank of Egypt (CBE), Financial Intelligence Unit (FIU), and MENA financial rules</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">3. Services Provided</h2>
            <ul className="list-disc pl-6 space-y-2">
              <li><strong>Pi Wallet Integration:</strong> Non-custodial &amp; custodial Pi Network Mainnet bridge</li>
              <li><strong>Multi-Currency Ledger:</strong> Unified double-entry EGP, SAR, USD, and Pi balances</li>
              <li><strong>Cross-Border &lt;3s Settlement:</strong> Sub-3 second EGP → Pi → SAR remittance corridor</li>
              <li><strong>Tokenized Cards:</strong> Freezeable virtual debit cards &amp; ML-KEM-768 one-time shopping cards</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">4. AML Policy &amp; GOD LOCK Governance</h2>
            <p className="mb-3">
              TEOS BankChain enforces automated 24/7 Anti-Money Laundering (AML) monitoring, OFAC/UN/EU sanctions checks,
              real-time Fraud AI scoring (auto-freeze above risk score 80), and 3-way GOD LOCK verification on transfers
              exceeding 50,000 EGP or 500 Pi.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">5. Risk Disclosure</h2>
            <p className="mb-3">
              Digital assets, RWA fractional tokens, and cross-border FX corridors carry market liquidity and protocol
              risks. Past yields on tokenized agricultural, gold, or solar assets do not guarantee future performance.
              Pi is not a security. TEOS is a technology platform, not a licensed bank. All Pi transactions are subject to Pi Network Terms.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">6. Contact Information</h2>
            <div className="bg-muted/50 p-4 rounded-lg not-prose text-sm space-y-1">
              <p><strong>TEOS Egypt (Elmahrosa International)</strong></p>
              <p>Email: ayman@teosegypt.com</p>
              <p>Website: bankchain.teosegypt.com</p>
              <p>Address: Cairo, Egypt</p>
            </div>
          </section>
        </div>
      </div>
      <SiteFooter />
    </div>
  )
}
