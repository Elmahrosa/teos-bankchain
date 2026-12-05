import Link from "next/link"
import { LanguageSwitcher } from "@/components/language-switcher"
import {
  Building2,
  ShieldCheck,
  Globe,
  Send,
  Linkedin,
  Github,
  Mail,
  MessageCircle,
  BookOpen,
  Code2,
} from "lucide-react"

type FooterLink = {
  href: string
  label: string
  description: string
  external?: boolean
  Icon: typeof Mail
}

const contactLinks: FooterLink[] = [
  {
    href: "mailto:ayman@teosegypt.com",
    label: "ayman@teosegypt.com",
    description: "Email ayman@teosegypt.com",
    Icon: Mail,
  },
  {
    href: "https://wa.me/201011161940",
    label: "WhatsApp +201011161940",
    description: "WhatsApp +201011161940",
    external: true,
    Icon: MessageCircle,
  },
  {
    href: "https://bankchain.teosegypt.com",
    label: "bankchain.teosegypt.com",
    description: "TEOS BankChain website",
    external: true,
    Icon: Globe,
  },
  {
    href: "https://teosegypt.com",
    label: "teosegypt.com",
    description: "TEOS Egypt website",
    external: true,
    Icon: Globe,
  },
  {
    href: "https://elmahrosa.org",
    label: "elmahrosa.org",
    description: "Elmahrosa International website",
    external: true,
    Icon: Globe,
  },
]

const socialLinks: FooterLink[] = [
  {
    href: "https://www.linkedin.com/company/elmahrosa-teos",
    label: "Company LinkedIn",
    description: "Elmahrosa on LinkedIn",
    external: true,
    Icon: Linkedin,
  },
  {
    href: "https://www.linkedin.com/in/aymanseif",
    label: "Founder LinkedIn",
    description: "Ayman Seif, Founder and CEO, on LinkedIn",
    external: true,
    Icon: Linkedin,
  },
  {
    href: "https://t.me/teosegypt",
    label: "Telegram",
    description: "Elmahrosa on Telegram",
    external: true,
    Icon: Send,
  },
  {
    href: "https://github.com/Elmahrosa",
    label: "GitHub",
    description: "Elmahrosa on GitHub",
    external: true,
    Icon: Github,
  },
  {
    href: "https://medium.com/@Elmahrosapi",
    label: "Medium",
    description: "Elmahrosa on Medium",
    external: true,
    Icon: BookOpen,
  },
  {
    href: "https://dev.to/teosegypt",
    label: "DEV",
    description: "Elmahrosa on DEV Community",
    external: true,
    Icon: Code2,
  },
]

function FooterAnchor({ link, className }: { link: FooterLink; className: string }) {
  const { href, label, description, external, Icon } = link
  return (
    <a
      href={href}
      aria-label={description}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className={className}
    >
      <Icon className="h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
      <span data-i18n-ignore>{label}</span>
    </a>
  )
}

export function SiteFooter({ compact = false }: { compact?: boolean }) {
  return (
    <footer className="mt-auto border-t border-border bg-background">
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        {!compact && (
          <div className="grid gap-8 border-b border-border pb-6 md:grid-cols-2 lg:grid-cols-[minmax(0,1.4fr)_16rem_20rem]">
            <div className="space-y-3 md:col-span-2 lg:col-span-1">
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
              <nav className="flex flex-wrap items-center gap-x-5 gap-y-2 pl-12 font-mono text-[0.62rem] uppercase tracking-[0.12em] text-muted-foreground">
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
              </nav>
            </div>

            <div className="space-y-3">
              <p className="eyebrow">Contact</p>
              <ul className="space-y-2">
                {contactLinks.map((link) => (
                  <li key={link.href}>
                    <FooterAnchor
                      link={link}
                      className="inline-flex items-center gap-2 text-xs text-muted-foreground transition-colors hover:text-foreground"
                    />
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-3">
              <p className="eyebrow">Follow</p>
              <ul className="flex flex-wrap gap-2">
                {socialLinks.map((link) => (
                  <li key={link.href}>
                    <FooterAnchor
                      link={link}
                      className="inline-flex items-center gap-1.5 border border-border px-2 py-1 font-mono text-[0.58rem] uppercase tracking-[0.1em] text-muted-foreground transition-colors hover:border-accent/60 hover:text-foreground"
                    />
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        <div className="flex flex-col justify-between gap-3 font-mono text-[0.58rem] uppercase leading-relaxed tracking-[0.12em] text-muted-foreground sm:flex-row sm:items-center">
          <p className="flex items-center gap-2 font-medium text-foreground/80">
            <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-accent" />
            TEOS BankChain - Powered by Pi Network · Pi Auth Only · Zero Emails
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <p>
              TEOS V11.3.1 Global Financial System. All Pi transactions subject to Pi Network Terms.
            </p>
            <LanguageSwitcher compact />
          </div>
        </div>
      </div>
    </footer>
  )
}
