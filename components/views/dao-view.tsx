"use client"

import { useState } from "react"
import { TeosPageShell } from "@/components/teos-page-shell"
import { bankingStore, useBankingStore } from "@/lib/banking-store"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Progress } from "@/components/ui/progress"
import { Vote, CheckCircle2, Plus } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

export function DaoView() {
  const state = useBankingStore()
  const { toast } = useToast()
  const [title, setTitle] = useState("")
  const [desc, setDesc] = useState("")

  const votingPower = state.v3.ipoState.userTeosCoins + state.v3.ipoState.stakedTeosCoins

  const handleVote = (id: string, vote: "YES" | "NO") => {
    try {
      bankingStore.voteDaoProposal(id, vote)
      toast({ title: `Voted ${vote}!`, description: "+5 XP earned · On-chain governance vote recorded." })
    } catch (err: any) {
      toast({ title: "Vote Rejected", description: err.message, variant: "destructive" })
    }
  }

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim() || !desc.trim()) return
    try {
      bankingStore.createDaoProposal(title, desc)
      setTitle("")
      setDesc("")
      toast({ title: "DAO Proposal Published!", description: "10 TEOS Coins locked for governance submission." })
    } catch (err: any) {
      toast({ title: "Submission Failed", description: err.message, variant: "destructive" })
    }
  }

  return (
    <TeosPageShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
                <Vote className="w-6 h-6 text-[#593B8B]" />
                TEOS DAO Governance — Pioneers Decide
              </h1>
              <Badge className="bg-emerald-600 text-white">Voting Power: {votingPower.toLocaleString()} TEOS</Badge>
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              Hold TEOS Coins to vote on fee policies, new Foreign RWA markets, and humanitarian allocations.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 space-y-4">
            {state.v3.daoProposals.map((p) => {
              const total = Math.max(1, p.yesVotes + p.noVotes)
              const yesPct = Math.round((p.yesVotes / total) * 100)
              return (
                <Card key={p.id} className="border-[#593B8B]/20">
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <Badge className={p.status === "Passed" ? "bg-emerald-600 text-white" : "bg-[#593B8B] text-white"}>
                        {p.status}
                      </Badge>
                      {p.userVoted && (
                        <span className="text-xs font-semibold text-emerald-600 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> You Voted {p.userVoted}
                        </span>
                      )}
                    </div>
                    <CardTitle className="text-base mt-1">{p.title}</CardTitle>
                    <CardDescription className="text-xs">{p.description}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="space-y-1 text-xs">
                      <div className="flex justify-between font-semibold">
                        <span className="text-emerald-600">YES: {yesPct}% ({p.yesVotes})</span>
                        <span className="text-muted-foreground">NO: {100 - yesPct}% ({p.noVotes})</span>
                      </div>
                      <Progress value={yesPct} className="h-2.5" />
                    </div>
                    {p.status === "Active" && (
                      <div className="flex gap-2">
                        <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white" onClick={() => handleVote(p.id, "YES")}>
                          Vote YES (+5 XP)
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => handleVote(p.id, "NO")}>
                          Vote NO (+5 XP)
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )
            })}
          </div>

          <Card className="lg:col-span-4 h-fit border-[#593B8B]/30">
            <CardHeader>
              <CardTitle className="text-base">Create New Proposal</CardTitle>
              <CardDescription className="text-xs">Requires 10 TEOS Coins to submit</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreate} className="space-y-3">
                <div>
                  <Label className="text-xs">Proposal Title</Label>
                  <Input placeholder="e.g., Launch Tokyo Pi RWA Fund" value={title} onChange={(e) => setTitle(e.target.value)} required />
                </div>
                <div>
                  <Label className="text-xs">Details &amp; Rationale</Label>
                  <Textarea rows={4} placeholder="Describe expected impact..." value={desc} onChange={(e) => setDesc(e.target.value)} required />
                </div>
                <Button type="submit" className="w-full bg-[#593B8B] text-white">
                  <Plus className="w-4 h-4 mr-1.5" /> Submit Proposal (10 TEOS)
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </TeosPageShell>
  )
}
