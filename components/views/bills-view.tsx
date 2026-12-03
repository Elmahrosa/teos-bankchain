"use client"

import { useState } from "react"
import { TeosPageShell } from "@/components/teos-page-shell"
import { bankingStore, useBankingStore, type BillReceipt } from "@/lib/banking-store"
import { ConfettiCelebration } from "@/components/confetti-celebration"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Receipt, Zap, CheckCircle2, Download } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

const CATEGORIES = ["Electricity", "Water", "Internet", "Phone Pulsa", "Netflix", "Spotify"] as const

export function BillsView() {
  const state = useBankingStore()
  const { toast } = useToast()

  const [category, setCategory] = useState<string>("Electricity")
  const [provider, setProvider] = useState("National Power Grid (PLN / Cairo)")
  const [accountNumber, setAccountNumber] = useState("8841-2209-44")
  const [amountPi, setAmountPi] = useState("4.5")
  const [receipt, setReceipt] = useState<BillReceipt | null>(null)
  const [showConfetti, setShowConfetti] = useState(false)

  const handlePay = () => {
    const amt = Number.parseFloat(amountPi)
    if (!Number.isFinite(amt) || amt <= 0 || !accountNumber.trim()) return
    try {
      const rec = bankingStore.payBillV5(category, provider, accountNumber, amt)
      setReceipt(rec)
      setShowConfetti(true)
      toast({ title: "Bill Paid with Pi!", description: `${rec.provider} settled (${rec.receiptCode})` })
    } catch (err: any) {
      toast({ title: "Payment Failed", description: err.message, variant: "destructive" })
    }
  }

  return (
    <TeosPageShell>
      <ConfettiCelebration active={showConfetti} onComplete={() => setShowConfetti(false)} />

      <div className="space-y-6">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              <Receipt className="w-6 h-6 text-accent" />
              TEOS Bill Pay — Utilities &amp; Subscriptions
            </h1>
            <Badge className="bg-emerald-600 text-white">Flat 0.5 π Fee</Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Pay electricity, water, fiber internet, mobile top-ups, Netflix, and Spotify directly with Pi.
          </p>
        </div>

        {/* Category Pills */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {CATEGORIES.map((c) => (
            <Button
              key={c}
              variant={category === c ? "default" : "outline"}
              className={category === c ? "bg-primary text-primary-foreground" : ""}
              onClick={() => {
                setCategory(c)
                setProvider(`${c} Global Partner`)
              }}
            >
              <Zap className="w-3.5 h-3.5 mr-1.5" />
              {c}
            </Button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Card className="lg:col-span-6 border-accent/25">
            <CardHeader>
              <CardTitle className="text-base">Pay {category} Bill</CardTitle>
              <CardDescription>Instant confirmation receipt · Flat 0.5 π settlement fee</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <Label className="text-xs">Provider</Label>
                <Input value={provider} onChange={(e) => setProvider(e.target.value)} />
              </div>
              <div>
                <Label className="text-xs">Account / Meter / Phone Number</Label>
                <Input value={accountNumber} onChange={(e) => setAccountNumber(e.target.value)} />
              </div>
              <div>
                <Label className="text-xs">Amount (Pi)</Label>
                <Input type="number" step="0.1" min="0.1" value={amountPi} onChange={(e) => setAmountPi(e.target.value)} />
              </div>
              <Button className="w-full min-h-12 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold" onClick={handlePay}>
                Pay {(Number.parseFloat(amountPi) || 0) + 0.5} π (Incl. 0.5 π Fee)
              </Button>
            </CardContent>
          </Card>

          <Card className="lg:col-span-6">
            <CardHeader>
              <CardTitle className="text-base">Saved Bills (1-Tap Fill)</CardTitle>
              <CardDescription>Frequently paid accounts</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {state.v3.savedBills.map((b) => (
                <div key={b.id} className="rounded-lg border p-3 text-xs flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-sm">{b.provider}</p>
                    <p className="text-muted-foreground">{b.category} · {b.accountNumber}</p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setCategory(b.category)
                      setProvider(b.provider)
                      setAccountNumber(b.accountNumber)
                      setAmountPi(String(b.defaultPi))
                    }}
                  >
                    Fill ({b.defaultPi} π)
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent Bill Receipts</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            {state.v3.billReceipts.map((r) => (
              <div key={r.id} className="rounded-lg border p-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-semibold text-sm">{r.provider} ({r.category})</p>
                  <p className="font-mono text-muted-foreground">{r.receiptCode} · Account: {r.accountNumber}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-bold">{r.amountPi} π (+{r.feePi} π fee)</span>
                  <Button size="sm" variant="ghost" onClick={() => setReceipt(r)}>
                    <Download className="w-3.5 h-3.5 mr-1" /> Receipt
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Dialog open={Boolean(receipt)} onOpenChange={(o) => !o && setReceipt(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-emerald-600">
              <CheckCircle2 className="w-5 h-5" />
              Official Pi Bill Receipt
            </DialogTitle>
            <DialogDescription>Verified on TEOS Settlement Ledger</DialogDescription>
          </DialogHeader>
          {receipt && (
            <div className="rounded-lg border bg-muted/40 p-4 text-xs space-y-1.5 font-mono">
              <p><strong>Receipt:</strong> {receipt.receiptCode}</p>
              <p><strong>Provider:</strong> {receipt.provider}</p>
              <p><strong>Account:</strong> {receipt.accountNumber}</p>
              <p><strong>Amount:</strong> {receipt.amountPi} π + {receipt.feePi} π fee</p>
              <p><strong>Date:</strong> {new Date(receipt.createdAt).toLocaleString()}</p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </TeosPageShell>
  )
}
