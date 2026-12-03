"use client"

import { useState } from "react"
import { TeosPageShell } from "@/components/teos-page-shell"
import { bankingStore, useBankingStore } from "@/lib/banking-store"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { Users, Send, CheckCircle2, XCircle, Sparkles } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

export function FamilyView() {
  const state = useBankingStore()
  const { toast } = useToast()
  const kid = state.v3.familyKids[0]

  const [allowanceAmt, setAllowanceAmt] = useState("5")
  const [reqItem, setReqItem] = useState("Science Kit")
  const [reqAmt, setReqAmt] = useState("4")

  if (!kid) return null

  return (
    <TeosPageShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
                <Users className="w-6 h-6 text-accent" />
                TEOS Family — Parent &amp; Kid Wallet
              </h1>
              <Badge className="bg-emerald-600 text-white">Guardian Safe Mode</Badge>
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              Manage {kid.name} ({kid.piUsername}) allowance, daily Pi spending limits, and parent approval requests.
            </p>
          </div>
          <Badge variant="outline" className="text-sm px-3 py-1.5 font-bold">
            Kid Balance: {kid.balancePi.toFixed(2)} π
          </Badge>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Parent Controls & Allowance */}
          <Card className="lg:col-span-6 border-accent/25">
            <CardHeader>
              <CardTitle className="text-base">Allowance &amp; Daily Limit Controls</CardTitle>
              <CardDescription>Instant parent top-up &amp; safety toggles</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="flex gap-2 items-end">
                <div className="flex-1">
                  <Label className="text-xs">Send Instant Allowance (Pi)</Label>
                  <Input type="number" min="0.5" step="0.5" value={allowanceAmt} onChange={(e) => setAllowanceAmt(e.target.value)} />
                </div>
                <Button
                  className="bg-primary hover:bg-primary/90 text-primary-foreground"
                  onClick={() => {
                    try {
                      const amt = Number.parseFloat(allowanceAmt) || 1
                      bankingStore.sendKidAllowance(kid.id, amt)
                      toast({ title: "Allowance Sent!", description: `+${amt} π credited to ${kid.name}` })
                    } catch (err: any) {
                      toast({ title: "Failed", description: err.message, variant: "destructive" })
                    }
                  }}
                >
                  <Send className="w-4 h-4 mr-1.5" />
                  Send Allowance
                </Button>
              </div>

              <div className="space-y-2 rounded-lg border p-3.5">
                <div className="flex items-center justify-between text-xs font-medium">
                  <span>Daily Spending Limit</span>
                  <span className="font-bold text-accent">{kid.dailyLimitPi} π / day</span>
                </div>
                <Slider
                  value={[kid.dailyLimitPi]}
                  min={0.5}
                  max={20}
                  step={0.5}
                  onValueChange={([v]) => bankingStore.updateKidControls(kid.id, v, kid.blockShopSpending)}
                />
              </div>

              <div className="flex items-center justify-between rounded-lg border p-3.5">
                <div>
                  <p className="text-sm font-medium">Block TEOS Shop Direct Spending</p>
                  <p className="text-xs text-muted-foreground">Require parent approval before any marketplace checkout</p>
                </div>
                <Switch
                  checked={kid.blockShopSpending}
                  onCheckedChange={(v) => bankingStore.updateKidControls(kid.id, kid.dailyLimitPi, v)}
                />
              </div>
            </CardContent>
          </Card>

          {/* Pending Requests & Kid Request Simulator */}
          <Card className="lg:col-span-6">
            <CardHeader>
              <CardTitle className="text-base">Pending Pi Approval Requests</CardTitle>
              <CardDescription>Approve or decline purchases requested by {kid.name}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                {kid.pendingRequests.map((req) => (
                  <div key={req.id} className="rounded-lg border p-3 text-xs flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold text-sm">{req.item}</p>
                      <p className="text-muted-foreground">Requested: {req.amountPi} π</p>
                    </div>
                    {req.status === "pending" ? (
                      <div className="flex gap-1.5">
                        <Button size="sm" className="bg-emerald-600 text-white" onClick={() => bankingStore.decideKidRequest(kid.id, req.id, true)}>
                          <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Approve
                        </Button>
                        <Button size="sm" variant="destructive" onClick={() => bankingStore.decideKidRequest(kid.id, req.id, false)}>
                          <XCircle className="w-3.5 h-3.5 mr-1" /> Decline
                        </Button>
                      </div>
                    ) : (
                      <Badge className="capitalize">{req.status}</Badge>
                    )}
                  </div>
                ))}
              </div>

              <div className="border-t pt-3 space-y-2">
                <p className="text-xs font-semibold text-muted-foreground">Simulate Kid Request (&ldquo;Request More Pi&rdquo;)</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <Input value={reqItem} onChange={(e) => setReqItem(e.target.value)} placeholder="Item" />
                  <Input type="number" value={reqAmt} onChange={(e) => setReqAmt(e.target.value)} placeholder="Pi" />
                  <Button
                    variant="outline"
                    onClick={() => {
                      bankingStore.requestMorePiFromKid(kid.id, reqItem, Number.parseFloat(reqAmt) || 2)
                      toast({ title: "Request Submitted", description: `${kid.name} requested ${reqAmt} π` })
                    }}
                  >
                    <Sparkles className="w-3.5 h-3.5 mr-1" /> Request Pi
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Kid Spending Logs */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent Family Wallet Activity</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            {kid.transactions.map((t) => (
              <div key={t.id} className="rounded-lg border p-3 flex items-center justify-between">
                <span className="font-medium">{t.label}</span>
                <span className="font-bold">{t.amountPi} π</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </TeosPageShell>
  )
}
