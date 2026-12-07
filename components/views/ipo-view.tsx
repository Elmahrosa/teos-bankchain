"use client"

import { useCallback, useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { TeosPageShell } from "@/components/teos-page-shell"
import { TeosContractBadge } from "@/components/teos-contract-badge"
import { TeosStakingPanel } from "@/components/teos-staking-panel"
import { FinancialDisclaimer } from "@/components/financial-disclaimer"
import { ConfettiCelebration } from "@/components/confetti-celebration"
import { useAuth } from "@/contexts/auth-context"
import { bankingStore, useBankingStore } from "@/lib/banking-store"
import { ALT_ASSETS_ENABLED } from "@/lib/features"
import { AltAssetsUnavailable } from "@/components/alt-assets-unavailable"
import { isPiBrowser, piPay } from "@/src/pi"
import {
  TEOS_MINT,
  TEOS_SOLSCAN_URL,
  getSolscanAccountUrl,
  isValidSolanaAddress,
} from "@/lib/teos-contract"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import {
  AlertTriangle,
  Award,
  Coins,
  ExternalLink,
  Percent,
  RefreshCw,
  Sparkles,
  TrendingUp,
  Vote,
} from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface IpoApiState {
  sale: {
    teosPerPi: number
    piFeePi: number
    totalSupply: number | null
    soldTeos: number
    remaining: number | null
    progressPct: number
    ipoPaused: boolean
    globalKillSwitch: boolean
  }
  treasury: {
    teosTreasuryWallet: string | null
    teosTreasuryBalance: number | null
    teosTreasuryAvailable: boolean
    piTreasuryWallet: string | null
    piTreasuryBalance: number | null
    piTreasuryAvailable: boolean
  }
  userPurchases: Array<{
    id: string
    piTxId: string
    solanaWallet: string
    piAmount: number
    teosAmount: number
    status: "pending_delivery" | "completed" | "failed_delivery" | "refunded"
    solanaTxHash: string | null
    explorerUrl: string | null
    piExplorerUrl: string
    error: string | null
    createdAt: string
  }>
  userIpoBalance: number
}

export function IpoView() {
  const router = useRouter()
  const { isDemoMode, isAuthenticated } = useAuth()
  const state = useBankingStore()
  const { toast } = useToast()

  const [ipoData, setIpoData] = useState<IpoApiState | null>(null)
  const [buyPi, setBuyPi] = useState("10")
  const [solanaWallet, setSolanaWallet] = useState("")
  const [stepStatus, setStepStatus] = useState<string | null>(null)
  const [buying, setBuying] = useState(false)
  const [showConfetti, setShowConfetti] = useState(false)
  const [lastOrder, setLastOrder] = useState<{
    status: string
    solanaTxHash?: string | null
    explorerUrl?: string | null
    piTxId?: string
    error?: string
  } | null>(null)

  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = window.localStorage.getItem("teos_solana_wallet") || ""
      if (saved) setSolanaWallet(saved)
    }
  }, [])

  const loadIpo = useCallback(async () => {
    try {
      const res = await fetch("/api/teos/ipo", { cache: "no-store" })
      if (!res.ok) return
      const json = (await res.json()) as IpoApiState
      setIpoData(json)
    } catch {
      // keep existing
    }
  }, [])

  useEffect(() => {
    void loadIpo()
    const timer = setInterval(() => void loadIpo(), 30_000)
    return () => clearInterval(timer)
  }, [loadIpo])

  const teosPerPi = ipoData?.sale.teosPerPi ?? 10
  const feePi = ipoData?.sale.piFeePi ?? 0.01
  const totalSupply = isDemoMode ? state.v3.ipoState.totalSupply : ipoData?.sale.totalSupply ?? null
  const soldTeos = isDemoMode ? state.v3.ipoState.soldSupply : ipoData?.sale.soldTeos ?? 0
  const remainingTeos =
    totalSupply !== null ? Math.max(0, totalSupply - soldTeos) : null
  const progressPct =
    totalSupply && totalSupply > 0 ? Math.min(100, (soldTeos / totalSupply) * 100) : 0

  const parsedPi = Number.parseFloat(buyPi) || 0
  const teosReceived = Number((parsedPi * teosPerPi).toFixed(6))
  const totalPiWithFee = Number((parsedPi + feePi).toFixed(4))

  const handleBuyIpo = async (e: React.FormEvent) => {
    e.preventDefault()

    if (isDemoMode) {
      try {
        const coins = bankingStore.buyIpoTeosCoins(parsedPi)
        setShowConfetti(true)
        toast({
          title: "DEMO - NOT REAL MONEY: IPO Simulated",
          description: `+${coins.toLocaleString()} simulated TEOS added. No real TEOS will be sent on Solana.`,
        })
      } catch (err: unknown) {
        toast({
          title: "Demo Purchase Failed",
          description: err instanceof Error ? err.message : "Failed",
          variant: "destructive",
        })
      }
      return
    }

    if (!isAuthenticated) {
      toast({
        title: "Connect Pi Wallet Required",
        description: "Sign in with Pi Network Auth before purchasing $TEOS in the live IPO.",
        variant: "destructive",
      })
      router.push("/login")
      return
    }

    if (ipoData?.sale.globalKillSwitch || ipoData?.sale.ipoPaused) {
      toast({
        title: "IPO Temporarily Paused",
        description: "The Founder has temporarily paused IPO purchases.",
        variant: "destructive",
      })
      return
    }

    if (!Number.isFinite(parsedPi) || parsedPi <= 0) {
      toast({ title: "Enter Positive Pi Amount", variant: "destructive" })
      return
    }

    if (!isValidSolanaAddress(solanaWallet)) {
      toast({
        title: "Invalid Solana Address",
        description: "Enter a valid Solana Mainnet Base58 wallet address (Phantom, Solflare, etc.) to receive $TEOS SPL tokens.",
        variant: "destructive",
      })
      return
    }

    if (!isPiBrowser()) {
      toast({
        title: "Open in Pi Browser for Live Pi Payment",
        description: "Pi SDK createPayment executes exclusively inside Pi Browser. Or test safely in Demo Mode.",
        variant: "destructive",
      })
      return
    }

    if (typeof window !== "undefined") {
      window.localStorage.setItem("teos_solana_wallet", solanaWallet.trim())
    }

    setBuying(true)
    setLastOrder(null)
    try {
      setStepStatus("Step 1/2: Authorizing Pi payment via Pi SDK...")
      const piResult = (await piPay(
        parsedPi,
        `TEOS Global IPO: ${teosReceived} TEOS -> ${solanaWallet.trim().slice(0, 6)}...`,
        {
          purpose: "teos_ipo",
          solanaWallet: solanaWallet.trim(),
          teosAmount: teosReceived,
        },
      )) as { paymentId: string; txid: string }

      if (!piResult?.txid) {
        throw new Error("Pi SDK did not return a confirmed Pi transaction ID.")
      }

      setStepStatus("Step 2/2: Dispatching real $TEOS SPL tokens on Solana Mainnet...")
      const res = await fetch("/api/teos/ipo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          piAmount: parsedPi,
          solanaWallet: solanaWallet.trim(),
          piTxId: piResult.txid,
        }),
      })
      const json = await res.json()
      if (!res.ok || !json.success) {
        const errMsg = json.error || `Delivery failed, refund processing, Tx: ${piResult.txid}`
        setLastOrder({
          status: "failed_delivery",
          piTxId: piResult.txid,
          error: errMsg,
        })
        toast({
          title: "SPL Delivery Pending Refund",
          description: errMsg,
          variant: "destructive",
        })
        await loadIpo()
        return
      }

      setLastOrder({
        status: "completed",
        piTxId: piResult.txid,
        solanaTxHash: json.purchase?.solanaTxHash,
        explorerUrl: json.purchase?.explorerUrl,
      })
      setShowConfetti(true)
      toast({
        title: "$TEOS Delivered to Solana Wallet!",
        description: `${teosReceived.toLocaleString()} TEOS sent (Solscan Tx confirmed).`,
      })
      await loadIpo()
    } catch (err: unknown) {
      toast({
        title: "IPO Order Cancelled or Failed",
        description: err instanceof Error ? err.message : "Payment interrupted.",
        variant: "destructive",
      })
    } finally {
      setBuying(false)
      setStepStatus(null)
    }
  }

  if (!ALT_ASSETS_ENABLED) {
    return (
      <AltAssetsUnavailable
        title="TEOS Token Sale Not Available"
        description="The TEOS token sale is not available in this build. TEOS BankChain currently supports Pi payments only."
      />
    )
  }

  return (
    <TeosPageShell>
      <ConfettiCelebration active={showConfetti} onComplete={() => setShowConfetti(false)} />

      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
                <Coins className="w-6 h-6 text-amber-500" />
                TEOS Global IPO — Official $TEOS Solana SPL
              </h1>
              <Badge className="bg-amber-500 text-slate-950 font-bold">
                1 π = {teosPerPi} $TEOS
              </Badge>
              {isDemoMode && (
                <Badge className="bg-amber-400 text-[#0B1A3A] font-bold">
                  DEMO - NOT REAL MONEY
                </Badge>
              )}
              {(ipoData?.sale.ipoPaused || ipoData?.sale.globalKillSwitch) && (
                <Badge variant="destructive">IPO PAUSED</Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              Real 2-step atomic Pi -&gt; $TEOS Solana Mainnet SPL settlement ({TEOS_MINT.slice(0, 8)}…{TEOS_MINT.slice(-6)}).
            </p>
          </div>
          <Button type="button" variant="outline" className="min-h-12" onClick={() => void loadIpo()}>
            <RefreshCw className="w-4 h-4 mr-1.5" /> Refresh On-Chain IPO
          </Button>
        </div>

        {isDemoMode && (
          <div className="rounded-xl border border-amber-500/50 bg-amber-500/15 px-4 py-3 text-xs font-bold text-amber-900 dark:text-amber-200">
            DEMO - NOT REAL MONEY — Demo IPO purchases update local demo state only. No real $TEOS will be sent on Solana.
          </div>
        )}

        {/* Official $TEOS Smartcontract Live Metadata & Price */}
        <TeosContractBadge />

        {/* Real Sale Progress + Treasury Balances */}
        <Card className="border-accent/30">
          <CardHeader className="pb-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="text-base">Real Global Token Sale Progress</CardTitle>
              <Badge className="bg-emerald-600 text-white">
                {progressPct.toFixed(4)}% Sold
              </Badge>
            </div>
            <CardDescription className="text-xs">
              Real Sold (Verified DB + Solana Tx):{" "}
              <strong className="text-foreground">{soldTeos.toLocaleString()} TEOS</strong> /{" "}
              {totalSupply !== null ? `${totalSupply.toLocaleString()} TEOS` : "On-chain Supply Unavailable"} · Remaining:{" "}
              {remainingTeos !== null ? `${remainingTeos.toLocaleString()} TEOS` : "—"}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Progress value={progressPct} className="h-3" />

            {!isDemoMode && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg border p-3 bg-muted/20">
                  <p className="text-muted-foreground font-medium">TEOS Treasury Solana Wallet</p>
                  <p className="font-mono text-[11px] break-all mt-1">
                    {ipoData?.treasury.teosTreasuryWallet || "TEOS_TREASURY_WALLET not configured in .env"}
                  </p>
                  <div className="flex items-center justify-between mt-1.5">
                    <span>
                      On-chain Balance:{" "}
                      <strong>
                        {ipoData?.treasury.teosTreasuryAvailable && ipoData.treasury.teosTreasuryBalance !== null
                          ? `${ipoData.treasury.teosTreasuryBalance.toLocaleString()} TEOS`
                          : "Unavailable"}
                      </strong>
                    </span>
                    {ipoData?.treasury.teosTreasuryWallet && (
                      <a
                        href={getSolscanAccountUrl(ipoData.treasury.teosTreasuryWallet)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline inline-flex items-center gap-0.5"
                      >
                        Solscan <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>

                <div className="rounded-lg border p-3 bg-muted/20">
                  <p className="text-muted-foreground font-medium">Pi Treasury Wallet (Horizon)</p>
                  <p className="font-mono text-[11px] break-all mt-1">
                    {ipoData?.treasury.piTreasuryWallet || "PI_TREASURY_WALLET not configured in .env"}
                  </p>
                  <p className="mt-1.5">
                    Pi Balance:{" "}
                    <strong>
                      {ipoData?.treasury.piTreasuryAvailable && ipoData.treasury.piTreasuryBalance !== null
                        ? `${ipoData.treasury.piTreasuryBalance.toLocaleString()} π`
                        : "Unavailable"}
                    </strong>
                  </p>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              {[
                { icon: TrendingUp, title: "Share of Bank Profit", desc: "Quarterly dividend pool in Pi" },
                { icon: Vote, title: "Vote on Features", desc: "Real $TEOS DAO Voting Power" },
                { icon: Percent, title: "Lower Fees 50%", desc: "Instant fee rebates across TEOS" },
                { icon: Award, title: "Solana SPL Ownership", desc: "Self-custody in Phantom / Solflare" },
              ].map((b) => {
                const Icon = b.icon
                return (
                  <div key={b.title} className="rounded-lg border p-3 space-y-1">
                    <p className="font-bold flex items-center gap-1.5 text-sm">
                      <Icon className="w-4 h-4 text-accent" /> {b.title}
                    </p>
                    <p className="text-muted-foreground">{b.desc}</p>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>

        {/* Atomic 2-Step Buy Flow + Purchase History */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Card className="lg:col-span-6 border-accent/25">
            <CardHeader>
              <CardTitle className="text-base">Step 1 &amp; 2: Buy Real $TEOS with Pi</CardTitle>
              <CardDescription>
                Live Rate: 1 π = {teosPerPi} TEOS · Pi Network Fee: {feePi} π
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleBuyIpo} className="space-y-4">
                <div>
                  <Label className="text-xs">Amount to Invest (Pi)</Label>
                  <Input
                    type="number"
                    min="0.1"
                    step="any"
                    value={buyPi}
                    onChange={(e) => setBuyPi(e.target.value)}
                    className="min-h-12 text-lg font-bold mt-1"
                    required
                  />
                </div>

                {!isDemoMode && (
                  <div>
                    <Label className="text-xs">Your Solana Wallet Address (Required for $TEOS SPL Delivery)</Label>
                    <Input
                      placeholder="Enter Solana Base58 wallet address (e.g., Phantom / Solflare)"
                      value={solanaWallet}
                      onChange={(e) => setSolanaWallet(e.target.value)}
                      className="min-h-12 font-mono text-xs mt-1"
                      required
                    />
                  </div>
                )}

                <div className="rounded-lg border bg-emerald-500/10 border-emerald-500/30 p-3.5 text-xs space-y-1.5">
                  <div className="flex justify-between">
                    <span>Exchange Price</span>
                    <strong>1 π = {teosPerPi} TEOS</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Pi Network Fee (Estimated)</span>
                    <strong>{feePi} π (Total {totalPiWithFee} π)</strong>
                  </div>
                  <div className="flex items-center justify-between pt-1.5 border-t border-emerald-500/20">
                    <span className="font-semibold">You Receive on Solana</span>
                    <strong className="text-lg text-emerald-700 dark:text-emerald-300">
                      {teosReceived.toLocaleString()} TEOS
                    </strong>
                  </div>
                </div>

                {stepStatus && (
                  <p className="text-xs font-semibold text-accent dark:text-amber-300">{stepStatus}</p>
                )}

                {lastOrder && (
                  <div
                    className={`rounded-lg border p-3 text-xs space-y-1 ${
                      lastOrder.status === "completed"
                        ? "border-emerald-500/40 bg-emerald-500/10"
                        : "border-destructive/40 bg-destructive/10"
                    }`}
                  >
                    <p className="font-bold">
                      {lastOrder.status === "completed"
                        ? "Solana SPL Transfer Confirmed!"
                        : lastOrder.error || `Delivery failed, refund processing, Tx: ${lastOrder.piTxId}`}
                    </p>
                    {lastOrder.explorerUrl && (
                      <a
                        href={lastOrder.explorerUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 underline font-mono"
                      >
                        Solscan Tx: {lastOrder.solanaTxHash} <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                )}

                <Button
                  type="submit"
                  disabled={buying || (!isDemoMode && (Boolean(ipoData?.sale.ipoPaused) || Boolean(ipoData?.sale.globalKillSwitch)))}
                  className="w-full min-h-12 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold"
                >
                  <Sparkles className="w-4 h-4 mr-1.5" />
                  {buying
                    ? "Processing Atomic Settlement..."
                    : isDemoMode
                      ? "Simulate Demo IPO Purchase"
                      : "Pay with Pi SDK & Receive $TEOS on Solana"}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="lg:col-span-6">
            <CardHeader>
              <CardTitle className="text-base">Verified IPO Purchase History</CardTitle>
              <CardDescription className="text-xs">
                Real Pi Explorer + Solscan SPL Tx Links (0 fake records)
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              {!isAuthenticated ? (
                <div className="rounded-lg border border-dashed p-6 text-center space-y-3">
                  <p className="text-muted-foreground">Connect Pi Wallet to inspect your IPO orders.</p>
                  <Button type="button" className="min-h-12 bg-primary text-primary-foreground" onClick={() => router.push("/login")}>
                    Connect Pi Wallet
                  </Button>
                </div>
              ) : isDemoMode ? (
                <p className="text-muted-foreground text-center py-6 border rounded-lg border-dashed">
                  Demo IPO Balance: <strong>{state.v3.ipoState.userTeosCoins.toLocaleString()} DEMO TEOS</strong>. Switch to Real Pi Auth for live Solana purchase history.
                </p>
              ) : (ipoData?.userPurchases?.length || 0) === 0 ? (
                <p className="text-muted-foreground text-center py-8 border rounded-lg border-dashed">
                  No IPO purchase yet.
                </p>
              ) : (
                <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
                  {ipoData!.userPurchases.map((p) => (
                    <div key={p.id} className="rounded-lg border p-3 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-sm">
                          {p.piAmount} π -&gt; {p.teosAmount.toLocaleString()} TEOS
                        </span>
                        <Badge
                          className={
                            p.status === "completed"
                              ? "bg-emerald-600 text-white"
                              : p.status === "failed_delivery"
                                ? "bg-destructive text-white"
                                : "bg-amber-500 text-slate-950"
                          }
                        >
                          {p.status}
                        </Badge>
                      </div>
                      <p className="text-muted-foreground">
                        {new Date(p.createdAt).toLocaleString()} · To: {p.solanaWallet.slice(0, 6)}…{p.solanaWallet.slice(-4)}
                      </p>
                      <div className="flex flex-wrap gap-3 pt-1">
                        <a
                          href={p.piExplorerUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 underline"
                        >
                          Pi Tx <ExternalLink className="w-3 h-3" />
                        </a>
                        {p.explorerUrl && (
                          <a
                            href={p.explorerUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 underline text-accent dark:text-amber-300"
                          >
                            Solscan SPL Tx <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                      {p.error && <p className="text-destructive">{p.error}</p>}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Real $TEOS Staking Contract Section */}
        <div className="space-y-2">
          <h2 className="text-lg font-bold tracking-tight">$TEOS Real Yield Vault &amp; Staking</h2>
          <TeosStakingPanel onSuccess={() => void loadIpo()} />
        </div>

        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-950 dark:text-amber-200 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <p className="font-semibold">
            TEOS Coin is not a stock. Not a bank deposit. Price can go up or down. Trading involves risk. Past performance does not guarantee future results.
          </p>
        </div>

        <FinancialDisclaimer extraText={`Official $TEOS SPL Mint: ${TEOS_MINT} (${TEOS_SOLSCAN_URL})`} />
      </div>
    </TeosPageShell>
  )
}
