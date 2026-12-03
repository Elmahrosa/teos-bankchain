"use client"

import { useCallback, useEffect, useState } from "react"
import {
  TEOS_MINT,
  TEOS_SOLSCAN_URL,
  type TeosHoldersResult,
  type TeosOnChainMetadata,
  type TeosPriceResult,
} from "@/lib/teos-contract"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Check, Copy, ExternalLink, RefreshCw, ShieldCheck } from "lucide-react"

interface ContractApiResponse {
  mint: string
  solscanUrl: string
  metadata: TeosOnChainMetadata
  holders: TeosHoldersResult
}

export function TeosContractBadge({ compact = false }: { compact?: boolean }) {
  const [copied, setCopied] = useState(false)
  const [contractData, setContractData] = useState<ContractApiResponse | null>(null)
  const [priceData, setPriceData] = useState<TeosPriceResult | null>(null)
  const [loading, setLoading] = useState(true)

  const refreshAll = useCallback(async () => {
    setLoading(true)
    try {
      const [cRes, pRes] = await Promise.all([
        fetch("/api/teos/contract", { cache: "no-store" }),
        fetch("/api/teos/price", { cache: "no-store" }),
      ])
      if (cRes.ok) {
        const cJson = (await cRes.json()) as ContractApiResponse
        setContractData(cJson)
      }
      if (pRes.ok) {
        const pJson = (await pRes.json()) as TeosPriceResult
        setPriceData(pJson)
      } else {
        setPriceData({
          usdPrice: null,
          source: "Jupiter / CoinGecko / Birdeye",
          updatedAt: new Date().toISOString(),
          available: false,
          error: "Price Unavailable",
        })
      }
    } catch {
      setPriceData({
        usdPrice: null,
        source: "Jupiter / CoinGecko / Birdeye",
        updatedAt: new Date().toISOString(),
        available: false,
        error: "Price Unavailable",
      })
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refreshAll()
    const timer = setInterval(() => {
      void refreshAll()
    }, 30_000)
    return () => clearInterval(timer)
  }, [refreshAll])

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(TEOS_MINT)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      // clipboard blocked
    }
  }

  const meta = contractData?.metadata
  const holders = contractData?.holders

  return (
    <Card className="border-accent/30 bg-gradient-to-br from-accent/5 via-background to-amber-500/5">
      <CardContent className="pt-4 pb-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="bg-primary text-primary-foreground font-semibold">
              <ShieldCheck className="w-3.5 h-3.5 mr-1" />
              Official $TEOS SPL Contract
            </Badge>
            <Badge variant="outline" className="text-xs">
              Solana Mainnet · {meta?.source || "On-chain Solana"}
            </Badge>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="outline" size="sm" className="min-h-12 text-xs" onClick={handleCopy}>
              {copied ? <Check className="w-3.5 h-3.5 mr-1 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 mr-1" />}
              {copied ? "Copied Mint" : "Copy Contract"}
            </Button>
            <Button type="button" variant="outline" size="sm" className="min-h-12 text-xs" asChild>
              <a href={TEOS_SOLSCAN_URL} target="_blank" rel="noopener noreferrer">
                View on Solscan
                <ExternalLink className="w-3.5 h-3.5 ml-1" />
              </a>
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="min-h-12 text-xs"
              onClick={() => void refreshAll()}
              disabled={loading}
            >
              <RefreshCw className={`w-3.5 h-3.5 mr-1 ${loading ? "animate-spin" : ""}`} />
              Retry
            </Button>
          </div>
        </div>

        <div className="rounded-lg border bg-muted/40 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-muted-foreground">SPL Mint Address:</span>
          <code className="font-mono font-semibold break-all text-foreground">{TEOS_MINT}</code>
        </div>

        {!compact && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
            <div className="rounded-lg border bg-background p-2.5">
              <p className="text-muted-foreground">Live $TEOS Price</p>
              <p className="text-sm font-bold tabular-nums mt-0.5">
                {priceData?.available && priceData.usdPrice !== null
                  ? `$${priceData.usdPrice.toFixed(6)}`
                  : priceData?.error || "Price Unavailable"}
              </p>
              <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                {priceData?.source || "Jupiter / CoinGecko"} ·{" "}
                {priceData?.updatedAt
                  ? new Date(priceData.updatedAt).toLocaleTimeString([], { hour12: false })
                  : "—"}
              </p>
            </div>

            <div className="rounded-lg border bg-background p-2.5">
              <p className="text-muted-foreground">On-Chain Supply ({meta?.symbol || "TEOS"})</p>
              <p className="text-sm font-bold tabular-nums mt-0.5">
                {meta?.available && meta.totalSupply !== null
                  ? `${meta.totalSupply.toLocaleString(undefined, { maximumFractionDigits: 4 })} TEOS`
                  : "Supply Unavailable"}
              </p>
              <p className="text-[11px] text-muted-foreground mt-0.5">Source: On-chain Solana</p>
            </div>

            <div className="rounded-lg border bg-background p-2.5">
              <p className="text-muted-foreground">On-Chain Decimals</p>
              <p className="text-sm font-bold tabular-nums mt-0.5">
                {meta?.available && meta.decimals !== null ? meta.decimals : meta?.error || "Decimals Unavailable"}
              </p>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                {meta?.available ? "Fetched via getMint" : "Click Retry to query RPC"}
              </p>
            </div>

            <div className="rounded-lg border bg-background p-2.5">
              <p className="text-muted-foreground">Token Holders</p>
              {holders?.count !== null && holders?.count !== undefined ? (
                <>
                  <p className="text-sm font-bold tabular-nums mt-0.5">{holders.count.toLocaleString()}</p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">{holders.source}</p>
                </>
              ) : (
                <>
                  <p className="text-sm font-semibold mt-0.5">{holders?.message || "Holders: Fetch via Explorer"}</p>
                  <a
                    href={TEOS_SOLSCAN_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[11px] text-accent dark:text-amber-300 underline inline-flex items-center gap-0.5 mt-0.5"
                  >
                    Open Solscan <ExternalLink className="w-2.5 h-2.5" />
                  </a>
                </>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
