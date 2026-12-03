"use client"

import { useCallback, useEffect, useState } from "react"
import { TeosPageShell } from "@/components/teos-page-shell"
import { TeosContractBadge } from "@/components/teos-contract-badge"
import { bankingStore, useBankingStore } from "@/lib/banking-store"
import { useAuth } from "@/contexts/auth-context"
import { FinancialDisclaimer } from "@/components/financial-disclaimer"
import { TEOS_MINT, TEOS_SOLSCAN_URL } from "@/lib/teos-contract"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Progress } from "@/components/ui/progress"
import { CheckCircle2, ExternalLink, Plus, RefreshCw, Vote } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface DaoProposalRow {
  id: string
  title: string
  description: string
  proposer: string
  proposerTxHash: string
  quorumTeos: number
  yesWeight: number
  noWeight: number
  voters: Record<string, { vote: "YES" | "NO"; weight: number; votedAt: string }>
  status: "Active" | "Executed" | "Rejected"
  endsAt: string
  executionTxHash: string | null
  createdAt: string
}

interface DaoApiResponse {
  authenticated: boolean
  username: string | null
  minCreateProposalTeos: number
  votingPower: {
    onChainTeos: number
    ipoBalance: number
    stakedTeos: number
    totalVotingPower: number
    onChainError: string | null
  }
  proposals: DaoProposalRow[]
  globalKillSwitch: boolean
}

export function DaoView() {
  const { isDemoMode, isAuthenticated } = useAuth()
  const state = useBankingStore()
  const { toast } = useToast()

  const [solanaWallet, setSolanaWallet] = useState("")
  const [daoData, setDaoData] = useState<DaoApiResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [title, setTitle] = useState("")
  const [desc, setDesc] = useState("")

  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = window.localStorage.getItem("teos_solana_wallet") || ""
      if (saved) setSolanaWallet(saved)
    }
  }, [])

  const loadDao = useCallback(async (walletOverride?: string) => {
    const target = (walletOverride ?? solanaWallet).trim()
    if (target && typeof window !== "undefined") {
      window.localStorage.setItem("teos_solana_wallet", target)
    }
    setLoading(true)
    try {
      const qs = target ? `?wallet=${encodeURIComponent(target)}` : ""
      const res = await fetch(`/api/teos/dao${qs}`, { cache: "no-store" })
      if (!res.ok) return
      const json = (await res.json()) as DaoApiResponse
      setDaoData(json)
    } catch {
      // keep existing
    } finally {
      setLoading(false)
    }
  }, [solanaWallet])

  useEffect(() => {
    void loadDao()
  }, [loadDao])

  const realVotingPower = daoData?.votingPower.totalVotingPower ?? 0
  const demoVotingPower = state.v3.ipoState.userTeosCoins + state.v3.ipoState.stakedTeosCoins
  const votingPower = isDemoMode ? demoVotingPower : realVotingPower
  const minCreate = daoData?.minCreateProposalTeos ?? 10
  const canCreateProposal = isDemoMode ? demoVotingPower >= 10 : realVotingPower >= minCreate

  const handleVote = async (id: string, vote: "YES" | "NO") => {
    if (isDemoMode) {
      try {
        bankingStore.voteDaoProposal(id, vote)
        toast({
          title: `DEMO - NOT REAL MONEY: Vote ${vote}`,
          description: "Simulated DAO governance preference recorded.",
        })
      } catch (err: unknown) {
        toast({ title: "Vote Rejected", description: err instanceof Error ? err.message : "Vote rejected.", variant: "destructive" })
      }
      return
    }

    if (!isAuthenticated) {
      toast({ title: "Pi Auth Required", description: "Connect Pi Wallet before casting a DAO vote.", variant: "destructive" })
      return
    }

    setSubmitting(true)
    try {
      const res = await fetch("/api/teos/dao", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "vote",
          proposalId: id,
          vote,
          solanaWallet: solanaWallet.trim(),
        }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || "Vote failed")
      toast({
        title: `Voted ${vote} (${json.weightUsed?.toLocaleString() || votingPower} TEOS Weight)`,
        description: "Verified $TEOS governance vote recorded.",
      })
      await loadDao()
    } catch (err: unknown) {
      toast({
        title: "Vote Rejected",
        description: err instanceof Error ? err.message : "Unable to vote.",
        variant: "destructive",
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim() || !desc.trim()) return

    if (isDemoMode) {
      try {
        bankingStore.createDaoProposal(title, desc)
        setTitle("")
        setDesc("")
        toast({ title: "DEMO Proposal Published!", description: "10 simulated TEOS Coins locked." })
      } catch (err: unknown) {
        toast({ title: "Submission Failed", description: err instanceof Error ? err.message : "Requires TEOS Coins.", variant: "destructive" })
      }
      return
    }

    setSubmitting(true)
    try {
      const res = await fetch("/api/teos/dao", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create",
          title: title.trim(),
          description: desc.trim(),
          solanaWallet: solanaWallet.trim(),
        }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || "Proposal creation failed")
      setTitle("")
      setDesc("")
      toast({
        title: "DAO Proposal Published!",
        description: "Verified 10 $TEOS threshold met and proposal opened for voting.",
      })
      await loadDao()
    } catch (err: unknown) {
      toast({
        title: "Submission Failed",
        description: err instanceof Error ? err.message : "Need 10 TEOS",
        variant: "destructive",
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <TeosPageShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
                <Vote className="w-6 h-6 text-accent" />
                TEOS DAO Governance — Verified $TEOS Voting
              </h1>
              {isDemoMode && <Badge className="bg-amber-400 text-[#0B1A3A] font-bold">DEMO - NOT REAL MONEY</Badge>}
              <Badge className="bg-emerald-600 text-white">
                Voting Power: {votingPower.toLocaleString()} TEOS
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              Voting power equals real On-Chain Solana $TEOS + IPO DB Balance + Active Staked $TEOS.
            </p>
          </div>
          <Button type="button" variant="outline" className="min-h-12" onClick={() => void loadDao()} disabled={loading}>
            <RefreshCw className={`w-4 h-4 mr-1.5 ${loading ? "animate-spin" : ""}`} /> Sync Power
          </Button>
        </div>

        <TeosContractBadge compact />

        {!isDemoMode && (
          <Card className="border-accent/20">
            <CardContent className="pt-4 pb-4 space-y-3 text-xs">
              <div className="flex flex-wrap gap-2 items-end">
                <div className="flex-1 min-w-[220px]">
                  <Label className="text-xs">Sync Solana Wallet Address for On-Chain $TEOS Voting Power</Label>
                  <Input
                    className="min-h-12 font-mono text-xs mt-1"
                    placeholder="Enter Solana Base58 wallet address"
                    value={solanaWallet}
                    onChange={(e) => setSolanaWallet(e.target.value)}
                  />
                </div>
                <Button type="button" variant="outline" className="min-h-12" onClick={() => void loadDao()}>
                  Verify On-Chain $TEOS
                </Button>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-lg border p-2.5">
                  <p className="text-muted-foreground">On-Chain Solana</p>
                  <p className="font-bold text-sm">{(daoData?.votingPower.onChainTeos ?? 0).toLocaleString()} TEOS</p>
                </div>
                <div className="rounded-lg border p-2.5">
                  <p className="text-muted-foreground">IPO Balance</p>
                  <p className="font-bold text-sm">{(daoData?.votingPower.ipoBalance ?? 0).toLocaleString()} TEOS</p>
                </div>
                <div className="rounded-lg border p-2.5">
                  <p className="text-muted-foreground">Active Staked</p>
                  <p className="font-bold text-sm">{(daoData?.votingPower.stakedTeos ?? 0).toLocaleString()} TEOS</p>
                </div>
              </div>
              {daoData?.votingPower.onChainError && (
                <p className="text-destructive">{daoData.votingPower.onChainError}</p>
              )}
            </CardContent>
          </Card>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 space-y-4">
            {isDemoMode ? (
              state.v3.daoProposals.map((p) => {
                const total = Math.max(1, p.yesVotes + p.noVotes)
                const yesPct = Math.round((p.yesVotes / total) * 100)
                return (
                  <Card key={p.id} className="border-accent/20">
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between">
                        <Badge className={p.status === "Passed" ? "bg-emerald-600 text-white" : "bg-primary text-primary-foreground"}>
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
                          <Button size="sm" className="min-h-12 flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold" onClick={() => void handleVote(p.id, "YES")}>
                            Vote YES
                          </Button>
                          <Button size="sm" variant="outline" className="min-h-12 flex-1" onClick={() => void handleVote(p.id, "NO")}>
                            Vote NO
                          </Button>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )
              })
            ) : (
              (daoData?.proposals || []).map((p) => {
                const total = Math.max(1, p.yesWeight + p.noWeight)
                const yesPct = p.yesWeight + p.noWeight > 0 ? Math.round((p.yesWeight / total) * 100) : 0
                const userHandle = daoData?.username?.replace(/^@/, "").toLowerCase() || ""
                const userVote = userHandle ? p.voters[userHandle] : undefined
                return (
                  <Card key={p.id} className="border-accent/20">
                    <CardHeader className="pb-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Badge
                          className={
                            p.status === "Executed"
                              ? "bg-emerald-600 text-white"
                              : p.status === "Rejected"
                                ? "bg-destructive text-white"
                                : "bg-primary text-primary-foreground"
                          }
                        >
                          {p.status}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          Quorum: {p.quorumTeos} TEOS · Ends {new Date(p.endsAt).toLocaleDateString()}
                        </span>
                      </div>
                      <CardTitle className="text-base mt-1">{p.title}</CardTitle>
                      <CardDescription className="text-xs">{p.description}</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="space-y-1 text-xs">
                        <div className="flex justify-between font-semibold">
                          <span className="text-emerald-600">YES: {p.yesWeight.toLocaleString()} TEOS ({yesPct}%)</span>
                          <span className="text-muted-foreground">NO: {p.noWeight.toLocaleString()} TEOS</span>
                        </div>
                        <Progress value={yesPct} className="h-2.5" />
                      </div>
                      {userVote && (
                        <p className="text-xs font-semibold text-emerald-600 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Your Verified Vote: {userVote.vote} ({userVote.weight.toLocaleString()} TEOS)
                        </p>
                      )}
                      {p.executionTxHash && (
                        <a
                          href={TEOS_SOLSCAN_URL}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs underline inline-flex items-center gap-1"
                        >
                          Execution Tx: {p.executionTxHash} <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                      {p.status === "Active" && !userVote && (
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            disabled={submitting || votingPower <= 0 || daoData?.globalKillSwitch}
                            className="min-h-12 flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                            onClick={() => void handleVote(p.id, "YES")}
                          >
                            Vote YES
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={submitting || votingPower <= 0 || daoData?.globalKillSwitch}
                            className="min-h-12 flex-1"
                            onClick={() => void handleVote(p.id, "NO")}
                          >
                            Vote NO
                          </Button>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )
              })
            )}
          </div>

          <Card className="lg:col-span-4 h-fit border-accent/30">
            <CardHeader>
              <CardTitle className="text-base">Create New Proposal</CardTitle>
              <CardDescription className="text-xs">
                Requires {minCreate} verified $TEOS to submit
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreate} className="space-y-3">
                <div>
                  <Label className="text-xs">Proposal Title</Label>
                  <Input
                    className="min-h-12"
                    placeholder="e.g., Add Tokyo Foreign RWA Fund"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <Label className="text-xs">Details &amp; Rationale</Label>
                  <Textarea
                    rows={4}
                    placeholder="Describe expected impact..."
                    value={desc}
                    onChange={(e) => setDesc(e.target.value)}
                    required
                  />
                </div>
                <Button
                  type="submit"
                  disabled={submitting || !canCreateProposal || (!isDemoMode && daoData?.globalKillSwitch)}
                  className="w-full min-h-12 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold"
                >
                  <Plus className="w-4 h-4 mr-1.5" />
                  {canCreateProposal ? `Submit Proposal (${minCreate} TEOS)` : `Need ${minCreate} TEOS`}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>

        <FinancialDisclaimer extraText={`Governance voting power verifies real $TEOS holdings (${TEOS_MINT}).`} />
      </div>
    </TeosPageShell>
  )
}
