"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useTheme } from "next-themes"
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@/components/ui/command"
import {
  Bot,
  Box,
  Building2,
  Calendar,
  Code2,
  Coins,
  CreditCard,
  Crown,
  FileBarChart,
  FileCheck2,
  Gamepad2,
  Gift,
  GraduationCap,
  HeartHandshake,
  HelpCircle,
  Home,
  HomeIcon,
  Landmark,
  MapPin,
  Moon,
  Plane,
  Play,
  Receipt,
  Rocket,
  Send,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Sprout,
  Store,
  Sun,
  TrendingUp,
  Trophy,
  Umbrella,
  Users,
  Vote,
  Wallet,
} from "lucide-react"
import { useAuth } from "@/contexts/auth-context"

const COMMAND_GROUPS = [
  {
    heading: "Core Banking & Cards",
    items: [
      { label: "Dashboard 2.0", href: "/client-dashboard", keywords: "balance home overview", icon: Home },
      { label: "Multi-Crypto Wallet", href: "/wallet", keywords: "pi usdt btc eth sol", icon: Wallet },
      { label: "TEOS Exchange", href: "/exchange", keywords: "swap trade convert usdt btc eur", icon: Coins },
      { label: "TEOS VISA Virtual Card", href: "/card", keywords: "debit freeze cvv card", icon: CreditCard },
      { label: "Bill Pay & Top-Up", href: "/bills", keywords: "electricity water internet pulsa netflix", icon: Receipt },
      { label: "Pi Loans (Pinjam Pi)", href: "/loans", keywords: "micro rwa collateral borrow", icon: Landmark },
      { label: "Global Remittance", href: "/remittance", keywords: "egypt saudi uae usa indonesia", icon: Send },
    ],
  },
  {
    heading: "Global Investments",
    items: [
      { label: "Foreign RWA Marketplace", href: "/rwa", keywords: "napa vineyard egypt gold solar dubai", icon: Sprout },
      { label: "TEOS Stock Market", href: "/stocks", keywords: "aapl tsla nvda amzn googl msft", icon: TrendingUp },
      { label: "Global Real Estate", href: "/real-estate", keywords: "dubai napa cairo paris property", icon: HomeIcon },
      { label: "Gold Vault 2.0", href: "/vault", keywords: "aswan 24k physical gold bullion", icon: ShieldCheck },
      { label: "Pi Staking Pools", href: "/staking", keywords: "apy yield lock reward", icon: Coins },
      { label: "AI Trading Bots", href: "/ai-trading", keywords: "conservative balanced aggressive auto", icon: Bot },
      { label: "Copy Trading", href: "/copy-trading", keywords: "whale mirror portfolio", icon: Users },
    ],
  },
  {
    heading: "Lifestyle & Commerce",
    items: [
      { label: "TEOS Shop Marketplace", href: "/shop", keywords: "iphone macbook nike coffee cart", icon: ShoppingBag },
      { label: "TEOS Travel", href: "/travel", keywords: "flights hotels cairo dubai", icon: Plane },
      { label: "TEOS Business & Merchant POS", href: "/business", keywords: "qr payment link merchant", icon: Store },
      { label: "TEOS Insurance", href: "/insurance", keywords: "phone travel rwa claim", icon: Umbrella },
      { label: "TEOS Junior & Family", href: "/junior", keywords: "kids allowance missions", icon: Users },
      { label: "Pi Academy", href: "/learn", keywords: "courses quiz rewards", icon: GraduationCap },
      { label: "Mini Games & Spin Wheel", href: "/game", keywords: "tapper tycoon spin", icon: Gamepad2 },
      { label: "TEOS NFT Collection", href: "/nft", keywords: "badge mythic legendary", icon: Sparkles },
    ],
  },
  {
    heading: "Global Financial V11.3.1",
    items: [
      { label: "TEOS Global IPO Coin", href: "/ipo", keywords: "teos coin stake token sale", icon: Coins },
      { label: "TEOS DAO Governance", href: "/dao", keywords: "vote proposal", icon: Vote },
      { label: "Pi Launchpad", href: "/launchpad", keywords: "ido solar green pay", icon: Rocket },
      { label: "Central Bank CBDC", href: "/central-bank", keywords: "governments cbdc institutions", icon: Landmark },
      { label: "Metaverse Virtual Bank", href: "/metaverse", keywords: "3d lobby avatar vault room", icon: Box },
      { label: "Global Charity Bank", href: "/charity-bank", keywords: "gaza africa asia donate", icon: HeartHandshake },
      { label: "OMNI PI Impact", href: "/impact", keywords: "humanitarian aid ledger", icon: HeartHandshake },
      { label: "TEOS PRO Membership", href: "/pro", keywords: "vip zero fee", icon: Crown },
    ],
  },
  {
    heading: "Community, Security & Tools",
    items: [
      { label: "Community Social Feed", href: "/community", keywords: "posts pioneer social", icon: Users },
      { label: "Events & Global Summit", href: "/events", keywords: "dubai cairo tickets", icon: Calendar },
      { label: "Pi ATM Map", href: "/atm-map", keywords: "cash withdraw cairo dubai london", icon: MapPin },
      { label: "Pioneer Leaderboard", href: "/leaderboard", keywords: "ranking top stakers", icon: Trophy },
      { label: "Refer & Earn", href: "/referral", keywords: "invite bonus", icon: Gift },
      { label: "Reports & Tax Export", href: "/reports", keywords: "pdf csv statement", icon: FileBarChart },
      { label: "TEOS Shield Security", href: "/security", keywords: "2fa freeze devices login history", icon: ShieldCheck },
      { label: "Proof of Reserves", href: "/proof-of-reserves", keywords: "merkle audit", icon: FileCheck2 },
      { label: "Developer Portal", href: "/developers", keywords: "api sdk openapi", icon: Code2 },
      { label: "Help & Support", href: "/help", keywords: "faq ticket", icon: HelpCircle },
    ],
  },
]

export function CommandPalette() {
  const [open, setOpen] = useState(false)
  const router = useRouter()
  const { resolvedTheme, setTheme } = useTheme()
  const { isAuthenticated, enterDemoMode } = useAuth()

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        setOpen((prev) => !prev)
      }
    }
    const onOpenEvent = () => setOpen(true)
    window.addEventListener("keydown", onKeyDown)
    window.addEventListener("teos-open-command-palette", onOpenEvent)
    return () => {
      window.removeEventListener("keydown", onKeyDown)
      window.removeEventListener("teos-open-command-palette", onOpenEvent)
    }
  }, [])

  const go = (href: string) => {
    setOpen(false)
    router.push(href)
  }

  return (
    <CommandDialog
      open={open}
      onOpenChange={setOpen}
      title="TEOS BankChain Quick Command"
      description="Jump to any TEOS V1–V11.3.1 module or trigger an instant action"
    >
      <CommandInput placeholder="Type a module, RWA asset, stock, or action..." />
      <CommandList className="max-h-[380px]">
        <CommandEmpty>No matching TEOS module found.</CommandEmpty>

        <CommandGroup heading="Quick Actions">
          <CommandItem
            onSelect={() => {
              setOpen(false)
              window.dispatchEvent(new Event("teos-open-ai-banker"))
            }}
          >
            <Bot className="text-[#593B8B]" />
            <span>Open TEOS AI Banker</span>
            <CommandShortcut>AI</CommandShortcut>
          </CommandItem>
          {!isAuthenticated && (
            <CommandItem
              onSelect={() => {
                enterDemoMode()
                go("/client-dashboard")
              }}
            >
              <Play className="text-emerald-600" />
              <span>Enter Demo Mode (Instant Sandbox)</span>
              <CommandShortcut>Demo</CommandShortcut>
            </CommandItem>
          )}
          <CommandItem
            onSelect={() => {
              setTheme(resolvedTheme === "dark" ? "light" : "dark")
              setOpen(false)
            }}
          >
            {resolvedTheme === "dark" ? <Sun className="text-amber-500" /> : <Moon className="text-slate-600" />}
            <span>Switch to {resolvedTheme === "dark" ? "Light" : "Dark"} Mode</span>
            <CommandShortcut>Theme</CommandShortcut>
          </CommandItem>
          <CommandItem onSelect={() => go("/")}>
            <Building2 className="text-[#593B8B]" />
            <span>TEOS BankChain Home</span>
            <CommandShortcut>/</CommandShortcut>
          </CommandItem>
        </CommandGroup>

        <CommandSeparator />

        {COMMAND_GROUPS.map((group) => (
          <CommandGroup key={group.heading} heading={group.heading}>
            {group.items.map((item) => (
              <CommandItem
                key={item.href}
                value={`${item.label} ${item.keywords} ${item.href}`}
                onSelect={() => go(item.href)}
              >
                <item.icon />
                <span>{item.label}</span>
                <CommandShortcut>{item.href}</CommandShortcut>
              </CommandItem>
            ))}
          </CommandGroup>
        ))}
      </CommandList>
    </CommandDialog>
  )
}
