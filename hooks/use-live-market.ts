"use client"

import { useCallback, useEffect, useState } from "react"
import type { MarketPricesPayload } from "@/lib/server-market-prices"
import {
  clearClientMarketCache,
  fetchDualModeMarketPrices,
  type MarketFeedDiagnostics,
} from "@/lib/client-market-fallback"
import { useAuth } from "@/contexts/auth-context"

export interface PlatformTelemetry {
  realUserCount: number
  realCountryCount: number
  realTvlPi: number
  activeVisitors: number
  globalKillSwitch: boolean
  killSwitchReason: string
  integrations: {
    piApiConfigured: boolean
    geminiAiConfigured: boolean
    exchangeApiConfigured: boolean
    travelApiConfigured: boolean
    mapsApiConfigured: boolean
  }
  updatedAt: string
}

export interface ExplorerTransaction {
  hash: string
  createdAt: string
  successful: boolean
  feeCharged: string
  sourceAccount: string
  memo: string
  explorerUrl: string
  network: "pi_mainnet" | "stellar_public"
}

export interface ExplorerState {
  connected: boolean
  validOnChainAddress?: boolean
  balancePi: number | null
  transactions: ExplorerTransaction[]
  explorerAccountUrl?: string
  source?: string
  message?: string
  updatedAt?: string
}

interface SharedMarketState {
  market: MarketPricesPayload | null
  marketLoading: boolean
  marketError: string | null
  marketDiagnostics: MarketFeedDiagnostics | null
}

let sharedMarketState: SharedMarketState = {
  market: null,
  marketLoading: true,
  marketError: null,
  marketDiagnostics: null,
}
let sharedMarketInFlight: Promise<MarketFeedDiagnostics> | null = null
const marketSubscribers = new Set<(next: SharedMarketState) => void>()

function publishMarketState(patch: Partial<SharedMarketState>) {
  sharedMarketState = { ...sharedMarketState, ...patch }
  marketSubscribers.forEach((cb) => cb(sharedMarketState))
}

export async function runSharedMarketFetch(force: boolean): Promise<MarketFeedDiagnostics> {
  if (force) {
    clearClientMarketCache()
    publishMarketState({ marketLoading: true, marketError: null })
  } else if (sharedMarketInFlight) {
    return sharedMarketInFlight
  }

  const exec = (async () => {
    try {
      const { payload, diagnostics } = await fetchDualModeMarketPrices({ force })
      const isOffline = payload.status === "OFFLINE" || payload.pi?.price === null
      if (isOffline) {
        console.error("[useLiveMarket] Market feed OFFLINE:", diagnostics.lastError || payload.error)
      }
      publishMarketState({
        market: payload,
        marketLoading: false,
        marketError: isOffline ? "Unavailable - Retry" : null,
        marketDiagnostics: diagnostics,
      })
      return diagnostics
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Market fetch failed"
      console.error("[useLiveMarket] Unexpected market fetch failure:", err)
      const fallbackDiag: MarketFeedDiagnostics = {
        mode: "Offline",
        lastStatusCode: 0,
        latencyMs: 0,
        serverLatencyMs: 0,
        lastError: msg,
        lastSuccessTime: sharedMarketState.marketDiagnostics?.lastSuccessTime ?? null,
        feedStatus: "OFFLINE",
        rawJson: msg,
        attempts: [],
        checkedAt: new Date().toISOString(),
      }
      publishMarketState({
        marketLoading: false,
        marketError: "Unavailable - Retry",
        marketDiagnostics: fallbackDiag,
      })
      return fallbackDiag
    } finally {
      sharedMarketInFlight = null
    }
  })()

  sharedMarketInFlight = exec
  return exec
}

let sharedVisitorId = ""
function getVisitorId(): string {
  if (typeof window === "undefined") return ""
  if (sharedVisitorId) return sharedVisitorId
  const existing = sessionStorage.getItem("teos_visitor_id")
  if (existing) {
    sharedVisitorId = existing
    return existing
  }
  const generated = `vis_${Math.random().toString(36).slice(2, 10)}`
  sessionStorage.setItem("teos_visitor_id", generated)
  sharedVisitorId = generated
  return generated
}

export function useLiveMarket() {
  const { user, isAuthenticated, isDemoMode } = useAuth()
  const [marketState, setMarketState] = useState<SharedMarketState>(sharedMarketState)
  const [telemetry, setTelemetry] = useState<PlatformTelemetry | null>(null)
  const [explorer, setExplorer] = useState<ExplorerState>({
    connected: false,
    balancePi: null,
    transactions: [],
    message: "No data yet - Connect Pi Wallet",
  })
  const [explorerLoading, setExplorerLoading] = useState(false)

  useEffect(() => {
    marketSubscribers.add(setMarketState)
    setMarketState(sharedMarketState)
    return () => {
      marketSubscribers.delete(setMarketState)
    }
  }, [])

  const refreshMarket = useCallback(() => {
    return runSharedMarketFetch(false)
  }, [])

  const retryMarket = useCallback(() => {
    return runSharedMarketFetch(true)
  }, [])

  const refreshTelemetry = useCallback(async () => {
    try {
      const visitorId = getVisitorId()
      const res = await fetch("/api/stats", {
        method: visitorId ? "POST" : "GET",
        headers: visitorId ? { "Content-Type": "application/json" } : undefined,
        body: visitorId ? JSON.stringify({ visitorId }) : undefined,
        cache: "no-store",
      })
      if (res.ok) {
        const data: PlatformTelemetry = await res.json()
        setTelemetry(data)
      }
    } catch (err) {
      console.error("[useLiveMarket] Failed to fetch telemetry:", err)
    }
  }, [])

  const refreshExplorer = useCallback(async () => {
    if (!isAuthenticated || isDemoMode || !user?.piWalletAddress) {
      setExplorer({
        connected: false,
        balancePi: null,
        transactions: [],
        message: isDemoMode ? "DEMO - NOT REAL MONEY" : "No data yet - Connect Pi Wallet",
      })
      return
    }
    setExplorerLoading(true)
    try {
      const res = await fetch(
        `/api/blockchain/explorer?address=${encodeURIComponent(user.piWalletAddress)}`,
        { cache: "no-store" },
      )
      if (res.ok) {
        const data: ExplorerState = await res.json()
        setExplorer(data)
      }
    } catch (err) {
      console.error("[useLiveMarket] Explorer fetch failed:", err)
    } finally {
      setExplorerLoading(false)
    }
  }, [isAuthenticated, isDemoMode, user?.piWalletAddress])

  useEffect(() => {
    refreshMarket()
    refreshTelemetry()
    const timer = setInterval(() => {
      refreshMarket()
      refreshTelemetry()
    }, 30_000)
    return () => clearInterval(timer)
  }, [refreshMarket, refreshTelemetry])

  useEffect(() => {
    refreshExplorer()
  }, [refreshExplorer])

  return {
    market: marketState.market,
    marketLoading: marketState.marketLoading,
    marketError: marketState.marketError,
    marketDiagnostics: marketState.marketDiagnostics,
    telemetry,
    explorer,
    explorerLoading,
    refreshMarket,
    retryMarket,
    refreshTelemetry,
    refreshExplorer,
  }
}
