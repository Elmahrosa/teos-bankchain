import Link from "next/link"
import { Building2, ShieldCheck } from "lucide-react"

export function SiteFooter({ compact = false }: { compact?: boolean }) {
  return (
    <footer className="border-t border-border bg-card/60 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-4">
        {!compact && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border/60">
            <div className="flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-lg bg-primary flex items-center justify-center">
                <Building2 className="h-3.5 w-3.5 text-primary-foreground" />
              </span>
              <div>
                <p className="text-sm font-bold tracking-tight">TEOS BankChain - Powered by Pi Network</p>
                <p className="text-xs text-muted-foreground">
                  TEOS BankChain is a Pi Ecosystem App. Authentication is powered by Pi Network. We do not collect
                  Email or Google accounts.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
              <Link href="/whitepaper" className="hover:text-foreground transition-colors">
                Whitepaper
              </Link>
              <Link href="/developers" className="hover:text-foreground transition-colors">
                Developers
              </Link>
              <Link href="/learn" className="hover:text-foreground transition-colors">
                Pi Academy
              </Link>
              <Link href="/rwa" className="hover:text-foreground transition-colors">
                RWA Market
              </Link>
              <Link href="/impact" className="hover:text-foreground transition-colors">
                Social Impact
              </Link>
              <Link href="/terms" className="hover:text-foreground transition-colors">
                Terms &amp; Risk
              </Link>
              <Link href="/privacy" className="hover:text-foreground transition-colors">
                Privacy
              </Link>
              <Link href="/api/docs" className="hover:text-foreground transition-colors">
                OpenAPI / ISO-20022
              </Link>
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-muted-foreground">
          <p className="flex items-center gap-1.5 font-medium text-foreground/80">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            TEOS BankChain is a Pi Ecosystem App. Authentication is powered by Pi Network. We do not collect Email or
            Google accounts.
          </p>
          <p className="leading-relaxed">
            Pi is not a security. TEOS is a technology platform, not a licensed bank. All Pi transactions are subject
            to Pi Network Terms.
          </p>
        </div>
      </div>
    </footer>
  )
}
