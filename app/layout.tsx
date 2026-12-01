import type React from "react"
import type { Metadata } from "next"
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google"
import { AuthProvider } from "@/contexts/auth-context"
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/toaster"
import { AIChatAssistant } from "@/components/ai-chat-assistant"
import { CommandPalette } from "@/components/command-palette"
import "./globals.css"

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
})

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-jetbrains",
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
    <html lang="en" suppressHydrationWarning className={`${jakarta.variable} ${jetbrains.variable}`}>
      <head>
        <script src="https://sdk.minepi.com/pi-sdk.js" async />
        <script
          dangerouslySetInnerHTML={{
            __html: `
window.PI_READY = false;
try {
  if (window.Pi) {
    Pi.init({ version: "2.0", sandbox: ${process.env.NEXT_PUBLIC_PI_SANDBOX === "true" ? "true" : "false"} });
    window.PI_READY = true;
  }
} catch(e) {}
            `,
          }}
        />
      </head>
      <body className="font-sans antialiased bg-background text-foreground">
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          <AuthProvider>
            {children}
            <CommandPalette />
            <AIChatAssistant />
            <Toaster />
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
