import type React from "react"
import type { Metadata } from "next"
import { Cormorant_Garamond, Inter, DM_Mono, Noto_Naskh_Arabic } from "next/font/google"
import { AuthProvider } from "@/contexts/auth-context"
import { ThemeProvider } from "@/components/theme-provider"
import { I18nProvider } from "@/components/i18n-provider"
import { Toaster } from "@/components/ui/toaster"
import { AIChatAssistant } from "@/components/ai-chat-assistant"
import { CommandPalette } from "@/components/command-palette"
import "./globals.css"

const serif = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-serif",
  display: "swap",
})

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-sans-inter",
  display: "swap",
})

const dmMono = DM_Mono({
  subsets: ["latin"],
  weight: ["300", "400", "500"],
  variable: "--font-mono-dm",
  display: "swap",
})

const arabic = Noto_Naskh_Arabic({
  subsets: ["arabic"],
  weight: ["400", "500", "600"],
  variable: "--font-arabic",
  display: "swap",
})

export const metadata: Metadata = {
  title: "TEOS BankChain — Pi Network Digital Banking",
  description:
    "Next-generation digital banking layer built on Pi Network delivering KYC/AML compliance, ISO-20022 settlement, multi-currency wallets, and AI-powered risk intelligence for Egypt and the MENA region.",
  openGraph: {
    title: "TEOS BankChain — Pi Network Digital Banking",
    description:
      "Next-generation digital banking layer built on Pi Network delivering KYC/AML compliance, ISO-20022 settlement, multi-currency wallets, and AI-powered risk intelligence for Egypt and the MENA region.",
  },
  manifest: "/manifest.json",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${serif.variable} ${inter.variable} ${dmMono.variable} ${arabic.variable}`}
    >
      <head>
        <script src="https://sdk.minepi.com/pi-sdk.js" async />
        <script dangerouslySetInnerHTML={{__html: `
window.PI_READY = false;
window.piReady = new Promise(function (resolve) {
  var sandbox = ${process.env.NEXT_PUBLIC_PI_SANDBOX === "true" ? "true" : "false"}, done = false, started = false;
  function finish(ok) { if (done) return; done = true; window.PI_READY = ok; resolve(ok); }
  function boot() {
    if (started) return;
    if (!window.Pi || typeof window.Pi.init !== 'function') return;
    started = true;
    try {
      var p = window.Pi.init({ version: '2.0', sandbox: sandbox });
      if (p && typeof p.then === 'function') p.then(function(){finish(true)}).catch(function(){finish(false)});
      else finish(true);
    } catch (e) { finish(false); }
  }
  if (window.Pi) return boot();
  var s = document.querySelector('script[src*="pi-sdk.js"]');
  if (s) s.addEventListener('load', boot);
  var n = 0, iv = setInterval(function(){ if (window.Pi) { clearInterval(iv); boot(); } else if (++n > 100) { clearInterval(iv); finish(false); } }, 100);
});
`}} />
      </head>
      <body className="font-sans antialiased bg-background text-foreground">
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          <I18nProvider>
            <AuthProvider>
              {children}
              <CommandPalette />
              <AIChatAssistant />
              <Toaster />
            </AuthProvider>
          </I18nProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
