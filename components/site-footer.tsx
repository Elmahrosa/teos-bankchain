import Link from "next/link"
import { Building2, ShieldCheck, Globe, MessageCircle, Send } from "lucide-react"

export function SiteFooter({ compact = false }: { compact?: boolean }) {
  return (
    <footer className="mt-auto border-t border-border bg-background">
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        {!compact && (
          <div className="flex flex-col justify-between gap-6 border-b border-border pb-6 md:flex-row md:items-center">
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center border border-border text-accent">
                <Building2 className="h-4 w-4" />
              </span>
              <div className="space-y-1.5">
                <p className="flex flex-wrap items-baseline gap-2">
                  <span className="font-serif text-xl font-medium tracking-[0.06em] text-foreground">TEOS</span>
                  <span className="font-mono text-[0.55rem] uppercase tracking-[0.2em] text-muted-foreground">
                    BankChain
                  </span>
                </p>
                <p className="max-w-xl text-xs leading-relaxed text-muted-foreground">
                  TEOS BankChain is a Pi Ecosystem App. Authentication is powered by Pi Network. We do not collect
                  Email or Google accounts.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3 font-mono text-[0.62rem] uppercase tracking-[0.12em] text-muted-foreground">
              <Link href="/about" className="transition-colors hover:text-foreground">
                About
              </Link>
              <Link href="/privacy" className="transition-colors hover:text-foreground">
                Privacy
              </Link>
              <Link href="/terms" className="transition-colors hover:text-foreground">
                Terms
              </Link>
              <Link href="/help" className="transition-colors hover:text-foreground">
                Contact
              </Link>
              <a
                href="https://minepi.com"
                target="_blank"
                rel="noopener noreferrer"
                className="transition-colors hover:text-foreground"
              >
                Pi Core Team
              </a>
              <div className="flex items-center gap-2 border-l border-border pl-3">
                <a
                  href="https://x.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="X Twitter"
                  className="text-accent transition-colors hover:text-foreground"
                >
                  <Globe className="w-3.5 h-3.5" />
                </a>
                <a
                  href="https://t.me"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Telegram"
                  className="text-accent transition-colors hover:text-foreground"
                >
                  <Send className="w-3.5 h-3.5" />
                </a>
                <a
                  href="https://discord.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Discord"
                  className="text-accent transition-colors hover:text-foreground"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-col justify-between gap-3 font-mono text-[0.58rem] uppercase leading-relaxed tracking-[0.12em] text-muted-foreground sm:flex-row sm:items-center">
          <p className="flex items-center gap-2 font-medium text-foreground/80">
            <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-accent" />
            TEOS BankChain - Powered by Pi Network · Pi Auth Only · Zero Emails
          </p>
          <p>
            TEOS V11.3.1 Global Financial System. All Pi transactions subject to Pi Network Terms.
          </p>
        </div>
      </div>
    </footer>
  )
}
