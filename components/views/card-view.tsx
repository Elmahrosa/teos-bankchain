"use client"

import { useState } from "react"
import { TeosPageShell } from "@/components/teos-page-shell"
import { useAuth } from "@/contexts/auth-context"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import {
  CreditCard,
  Snowflake,
  Eye,
  EyeOff,
  Copy,
  ShieldCheck,
  Smartphone,
  Sparkles,
  CheckCircle2,
  Cpu,
} from "lucide-react"
import { useToast } from "@/hooks/use-toast"

const CARD_TXNS = [
  { id: "ctx_1", merchant: "Netflix Ultra 4K", category: "Streaming", amountPi: 5, time: "Today, 09:12" },
  { id: "ctx_2", merchant: "Spotify Premium", category: "Music", amountPi: 2, time: "Yesterday" },
  { id: "ctx_3", merchant: "Amazon Global", category: "Shopping", amountPi: 12, time: "2 days ago" },
]

export function VirtualCardView() {
  const { user } = useAuth()
  const { toast } = useToast()

  const [frozen, setFrozen] = useState(false)
  const [showCvv, setShowCvv] = useState(false)
  const [dailyLimit, setDailyLimit] = useState(250)
  const [onlineShopping, setOnlineShopping] = useState(true)
  const [atmEnabled, setAtmEnabled] = useState(false)
  const [international, setInternational] = useState(true)
  const [walletPassModal, setWalletPassModal] = useState<"Apple Pay" | "Mobile Tap Pay" | null>(null)

  const [cats, setCats] = useState({ Shopping: true, Travel: true, Food: true, Gaming: false })

  const cardNumberFull = "5355 4892 7710 1234"
  const cardNumberMasked = "5355 **** **** 1234"

  return (
    <TeosPageShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
                <CreditCard className="w-6 h-6 text-[#593B8B]" />
                TEOS Virtual Card — Global Pi VISA Debit
              </h1>
              <Badge className="bg-amber-500 text-slate-950 font-semibold">V9 VISA Ready</Badge>
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              Spend Pi worldwide at millions of VISA terminals with automatic Pi-to-USD/EGP settlement.
            </p>
          </div>
          <Badge className={frozen ? "bg-sky-600 text-white" : "bg-emerald-600 text-white"}>
            {frozen ? "CARD FROZEN" : "ACTIVE & PROTECTED"}
          </Badge>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Card Visual + Quick Actions */}
          <div className="lg:col-span-5 space-y-4">
            <div
              className={`relative rounded-2xl p-6 text-white shadow-xl overflow-hidden transition-all ${
                frozen
                  ? "bg-gradient-to-br from-slate-800 via-sky-950 to-slate-900 opacity-85"
                  : "bg-gradient-to-br from-[#0B1A3A] via-[#1B2B5C] to-[#593B8B]"
              }`}
            >
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-2">
                  <div className="w-9 h-9 rounded-lg bg-amber-400/20 border border-amber-400/50 flex items-center justify-center font-bold text-amber-300">
                    π
                  </div>
                  <div>
                    <p className="text-xs font-bold tracking-wider text-amber-300">TEOS BANKCHAIN</p>
                    <p className="text-[10px] text-white/70">GLOBAL PI DEBIT</p>
                  </div>
                </div>
                <span className="font-extrabold italic tracking-widest text-xl text-amber-300">VISA</span>
              </div>

              <div className="flex items-center gap-3 mb-5">
                <Cpu className="w-8 h-8 text-amber-300" />
                <Badge className="bg-white/10 text-amber-200 border border-amber-300/30 text-[10px]">
                  Zero-Knowledge Tokenized
                </Badge>
              </div>

              <p className="font-mono text-xl sm:text-2xl tracking-widest font-semibold mb-6">
                {showCvv ? cardNumberFull : cardNumberMasked}
              </p>

              <div className="flex items-end justify-between text-xs">
                <div>
                  <p className="text-white/60 text-[10px]">CARD HOLDER</p>
                  <p className="font-mono font-bold text-sm">@{user?.piUsername || "demo_user"}</p>
                </div>
                <div>
                  <p className="text-white/60 text-[10px]">EXPIRES</p>
                  <p className="font-mono font-bold">12/29</p>
                </div>
                <div>
                  <p className="text-white/60 text-[10px]">CVV</p>
                  <p className="font-mono font-bold">{showCvv ? "842" : "***"}</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <Button
                variant={frozen ? "default" : "outline"}
                className={frozen ? "bg-sky-600 text-white" : ""}
                onClick={() => {
                  setFrozen((v) => !v)
                  toast({ title: frozen ? "Card Unfrozen" : "Card Frozen Instantly" })
                }}
              >
                <Snowflake className="w-4 h-4 mr-1.5" />
                {frozen ? "Unfreeze Card" : "Freeze Card"}
              </Button>
              <Button variant="outline" onClick={() => setShowCvv((v) => !v)}>
                {showCvv ? <EyeOff className="w-4 h-4 mr-1.5" /> : <Eye className="w-4 h-4 mr-1.5" />}
                {showCvv ? "Hide CVV" : "Show CVV"}
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  navigator.clipboard?.writeText(cardNumberFull)
                  toast({ title: "Card Number Copied", description: cardNumberFull })
                }}
              >
                <Copy className="w-4 h-4 mr-1.5" />
                Copy Number
              </Button>
              <Button
                className="bg-[#593B8B] hover:bg-[#492e75] text-white"
                onClick={() => setWalletPassModal("Apple Pay")}
              >
                <Smartphone className="w-4 h-4 mr-1.5" />
                Add to Device Pay
              </Button>
            </div>
          </div>

          {/* Card Controls & Spend Categories */}
          <Card className="lg:col-span-7">
            <CardHeader>
              <CardTitle className="text-base">Card Security &amp; Spending Controls</CardTitle>
              <CardDescription>Instant hardware-grade spending limits backed by Pi Vault liquidity</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="rounded-lg border p-4 space-y-2.5">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span>Daily Spending Limit</span>
                  <span className="text-[#593B8B] font-bold">{dailyLimit} π / day</span>
                </div>
                <Slider value={[dailyLimit]} min={10} max={500} step={10} onValueChange={([v]) => setDailyLimit(v)} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="rounded-lg border p-3 flex items-center justify-between text-xs">
                  <span>Online Shopping</span>
                  <Switch checked={onlineShopping} onCheckedChange={setOnlineShopping} />
                </div>
                <div className="rounded-lg border p-3 flex items-center justify-between text-xs">
                  <span>ATM Withdrawals</span>
                  <Switch checked={atmEnabled} onCheckedChange={setAtmEnabled} />
                </div>
                <div className="rounded-lg border p-3 flex items-center justify-between text-xs">
                  <span>International</span>
                  <Switch checked={international} onCheckedChange={setInternational} />
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-muted-foreground">Allowed Merchant Categories</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(Object.keys(cats) as Array<keyof typeof cats>).map((cat) => (
                    <div key={cat} className="rounded-lg border px-3 py-2 flex items-center justify-between text-xs">
                      <span>{cat}</span>
                      <Switch
                        checked={cats[cat]}
                        onCheckedChange={(v) => setCats((prev) => ({ ...prev, [cat]: v }))}
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 font-medium">
                  <Sparkles className="w-4 h-4 text-amber-600" />
                  Card Offers: <strong>10% off TEOS Travel</strong> &amp; <strong>5% Pi Cashback at TEOS Shop</strong>
                </span>
                <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => setWalletPassModal("Mobile Tap Pay")}>
                  Enable NFC Tap
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Card Transaction History */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Card Transaction History</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {CARD_TXNS.map((tx) => (
              <div key={tx.id} className="rounded-lg border p-3 text-xs flex items-center justify-between">
                <div>
                  <p className="font-semibold text-sm">{tx.merchant}</p>
                  <p className="text-muted-foreground">{tx.category} · {tx.time}</p>
                </div>
                <span className="font-bold text-sm">-{tx.amountPi} π</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Dialog open={Boolean(walletPassModal)} onOpenChange={(o) => !o && setWalletPassModal(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-emerald-600">
              <CheckCircle2 className="w-5 h-5" />
              TEOS VISA Card Tokenized for {walletPassModal}
            </DialogTitle>
            <DialogDescription>Contactless NFC pass provisioned using Pi Cryptographic Envelope.</DialogDescription>
          </DialogHeader>
          <div className="rounded-lg border bg-muted/40 p-4 text-xs space-y-1.5">
            <p className="flex items-center gap-1.5 font-semibold">
              <ShieldCheck className="w-4 h-4 text-emerald-600" /> Status: Active for Contactless Tap
            </p>
            <p className="text-muted-foreground">Masked PAN: {cardNumberMasked} · Settlement: Instant Pi Bridge</p>
          </div>
        </DialogContent>
      </Dialog>
    </TeosPageShell>
  )
}
