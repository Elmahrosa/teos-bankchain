"use client"

import Link from "next/link"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Building2, Shield, Zap, Globe, Lock, Smartphone, CheckCircle2, ArrowLeft } from "lucide-react"
import { ContactBadge } from "@/components/contact-badge"

export function AboutView() {
  return (
    <div className="min-h-screen bg-background">
      <div className="container max-w-6xl mx-auto px-4 py-8 space-y-8">
        <div className="flex items-center justify-between">
          <Button asChild variant="ghost" size="sm">
            <Link href="/login">
              <ArrowLeft className="h-4 w-4 mr-1.5" />
              Back to Pi Login
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/features">Explore Features</Link>
          </Button>
        </div>

        <div className="text-center space-y-4 py-6">
          <Badge className="bg-primary text-primary-foreground">Next-Generation Digital Banking</Badge>
          <h1 className="text-4xl md:text-5xl font-bold text-balance">TEOS BankChain</h1>
          <p className="text-lg text-muted-foreground text-balance max-w-3xl mx-auto">
            A next-generation digital banking layer built on the Pi Network delivering secure, compliant, and instant
            financial services for Egypt and the MENA region.
          </p>
        </div>

        <Card className="border-primary/20">
          <CardHeader>
            <CardTitle className="text-2xl">Our Vision</CardTitle>
            <CardDescription>Building the future of banking on Pi Network</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-base leading-relaxed">
              TEOS BankChain delivers secure KYC, AML, sanctions screening, ISO-20022 transactions, and Pi-powered
              identity. The platform includes a mobile-ready banking experience, real-time FX conversion, and a
              compliant financial engine tailored for Egypt and the GCC/MENA region.
            </p>
          </CardContent>
        </Card>

        <div className="grid md:grid-cols-2 gap-6">
          {[
            {
              icon: Shield,
              title: "Secure & Compliant",
              items: [
                "KYC/AML verification and continuous monitoring",
                "Automated sanctions screening (OFAC/EU/UN)",
                "ISO-20022 compliant transactions",
                "Append-only signed audit logs",
              ],
            },
            {
              icon: Zap,
              title: "Instant Transactions",
              items: [
                "Real-time transfers powered by Pi Network",
                "Multi-currency support (EGP/USD/SAR/PI)",
                "Live FX rates with Central Bank + Pi Oracle",
                "Settlement rails with bank & agent networks",
              ],
            },
            {
              icon: Lock,
              title: "Pi-Powered Identity Only",
              items: [
                "100% Pi Network Auth inside Pi Browser (no email, no Google)",
                "Pi Network KYC + ZK-KYC privacy proofs",
                "MFA & Founder PIN / 0.001 Pi verification",
                "HttpOnly HMAC-signed sessions",
              ],
            },
            {
              icon: Smartphone,
              title: "Mobile Banking",
              items: [
                "Native Android & iOS Capacitor builds",
                "Offline mode with encrypted local storage",
                "Push notifications for transactions",
                "AI-assisted compliance & bilingual support",
              ],
            },
            {
              icon: Building2,
              title: "Enterprise-Grade",
              items: [
                "Role-based access control (RBAC)",
                "Multi-tier approval workflows (Tier 1–3)",
                "Treasury dashboard with reconciliation",
                "SLA monitoring and uptime tracking",
              ],
            },
            {
              icon: Globe,
              title: "MENA Region Focus",
              items: [
                "Designed for Egypt and GCC markets",
                "Multi-language support (Arabic/English)",
                "Local payment & agent cash rails",
                "Regional CBE compliance frameworks",
              ],
            },
          ].map((sec) => (
            <Card key={sec.title}>
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-primary/10 rounded-lg">
                    <sec.icon className="h-5 w-5 text-primary" />
                  </div>
                  <CardTitle className="text-lg">{sec.title}</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                {sec.items.map((item) => (
                  <div key={item} className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" />
                    <span>{item}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="flex justify-center">
          <ContactBadge />
        </div>
      </div>
    </div>
  )
}
