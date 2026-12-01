import Link from "next/link"
import { Building2, ShieldCheck, Globe, MessageCircle, Send } from "lucide-react"

export function SiteFooter({ compact = false }: { compact?: boolean }) {
  return (
    <footer className="border-t border-border bg-card/60 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-4">
        {!compact && (
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-border/60">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-lg bg-[#0B1A3A] flex items-center justify-center">
                <Building2 className="h-4 w-4 text-amber-400" />
              </span>
              <div>
                <p className="text-sm font-bold tracking-tight">TEOS BankChain - Powered by Pi Network</p>
                <p className="text-xs text-muted-foreground">
                  TEOS BankChain is a Pi Ecosystem App. Authentication is powered by Pi Network. We do not collect
                  Email or Google accounts.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
              <Link href="/about" className="hover:text-foreground transition-colors">
                About
              </Link>
              <Link href="/privacy" className="hover:text-foreground transition-colors">
                Privacy
              </Link>
              <Link href="/terms" className="hover:text-foreground transition-colors">
                Terms
              </Link>
              <Link href="/help" className="hover:text-foreground transition-colors">
                Contact
              </Link>
              <a
                href="https://minepi.com"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-foreground transition-colors"
              >
                Pi Core Team
              </a>
              <div className="flex items-center gap-2 pl-2 border-l border-border">
                <a
                  href="https://x.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="X Twitter"
                  className="hover:text-foreground"
                >
                  <Globe className="w-3.5 h-3.5" />
                </a>
                <a
                  href="https://t.me"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Telegram"
                  className="hover:text-foreground"
                >
                  <Send className="w-3.5 h-3.5" />
                </a>
                <a
                  href="https://discord.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Discord"
                  className="hover:text-foreground"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-muted-foreground">
          <p className="flex items-center gap-1.5 font-medium text-foreground/80">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            TEOS BankChain - Powered by Pi Network · Pi Auth Only · Zero Emails
          </p>
          <p className="leading-relaxed">
            TEOS V11.3.1 Global Financial System. All Pi transactions subject to Pi Network Terms.
          </p>
        </div>
      </div>
    </footer>
  )
}
