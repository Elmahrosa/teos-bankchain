"use client"

import type React from "react"
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/contexts/auth-context"
import { AppShell } from "@/components/app-shell"
import { bankingStore } from "@/lib/banking-store"
import { SettlementService, type Agent } from "@/lib/settlement-types"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { MapPin, Star, TrendingUp, DollarSign } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

export function AgentsView() {
  const { isAuthenticated, isLoading, user } = useAuth()
  const router = useRouter()
  const { toast } = useToast()
  const [agents, setAgents] = useState<Agent[]>([])
  const [activeAction, setActiveAction] = useState<{ agent: Agent; mode: "deposit" | "withdrawal" } | null>(null)
  const [amount, setAmount] = useState("")

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/login")
      return
    }
    setAgents(SettlementService.getAgents())
  }, [isAuthenticated, isLoading, router])

  const handleAgentSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeAction) return
    const numAmount = Number.parseFloat(amount)
    if (!Number.isFinite(numAmount) || numAmount <= 0) return

    try {
      const txn = bankingStore.submitTransaction({
        type: activeAction.mode,
        amount: numAmount,
        currency: "EGP",
        description: `Agent ${activeAction.mode === "deposit" ? "Cash-In" : "Cash-Out"} via ${activeAction.agent.name}`,
        counterparty: activeAction.agent.name,
        rail: "agent_network",
        userId: user?.id,
        piUsername: user?.piUsername || "pioneer",
        userRole: user?.role,
      })

      toast({
        title: activeAction.mode === "deposit" ? "Cash-In Submitted" : "Cash-Out Submitted",
        description: `${numAmount.toLocaleString()} EGP (${txn.status}) at ${activeAction.agent.location}.`,
      })
      setAmount("")
      setActiveAction(null)
    } catch (err: any) {
      toast({ title: "Agent Transaction Failed", description: err.message, variant: "destructive" })
    }
  }

  if (isLoading || !isAuthenticated) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    )
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">TEOS Agent Network</h1>
          <p className="text-sm text-muted-foreground">Authorized cash-in and cash-out settlement points across Egypt</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {agents.map((agent) => (
            <Card key={agent.id}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <CardTitle className="text-base">{agent.name}</CardTitle>
                    <div className="flex items-center gap-1 mt-1 text-muted-foreground">
                      <MapPin className="w-3.5 h-3.5" />
                      <span className="text-xs">{agent.location}</span>
                    </div>
                  </div>
                  <Badge variant={agent.status === "active" ? "default" : "secondary"} className="capitalize">
                    {agent.status}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-2 gap-3 text-sm tabular-nums">
                  <div className="flex items-center gap-2">
                    <Star className="w-4 h-4 text-amber-500" />
                    <div>
                      <p className="text-xs text-muted-foreground">Rating</p>
                      <p className="font-semibold">{agent.rating.toFixed(1)}/5.0</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-primary" />
                    <div>
                      <p className="text-xs text-muted-foreground">Volume TX</p>
                      <p className="font-semibold">{agent.totalTransactions.toLocaleString()}</p>
                    </div>
                  </div>
                </div>
                <div className="flex items-start gap-2 p-3 bg-muted rounded-lg tabular-nums">
                  <DollarSign className="w-4 h-4 text-primary mt-0.5" />
                  <div>
                    <p className="text-xs text-muted-foreground">Liquidity Float</p>
                    <p className="font-bold text-sm">{agent.availableBalance.toLocaleString()} EGP</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Daily Limit: {agent.dailyLimit.toLocaleString()} EGP
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    className="flex-1"
                    onClick={() => setActiveAction({ agent, mode: "deposit" })}
                  >
                    Cash In
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="flex-1"
                    onClick={() => setActiveAction({ agent, mode: "withdrawal" })}
                  >
                    Cash Out
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <Dialog open={!!activeAction} onOpenChange={() => setActiveAction(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{activeAction?.mode === "deposit" ? "Agent Cash-In" : "Agent Cash-Out"}</DialogTitle>
            <DialogDescription>
              {activeAction?.agent.name} · {activeAction?.agent.location}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAgentSubmit} className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Amount (EGP)</Label>
              <Input
                type="number"
                min="50"
                step="1"
                required
                placeholder="Enter EGP amount"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setActiveAction(null)}>
                Cancel
              </Button>
              <Button type="submit">Confirm</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </AppShell>
  )
}
