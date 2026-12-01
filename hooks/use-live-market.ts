"use client"

import { useCallback, useEffect, useState } from "react"
import type { LiveMarketPayload } from "@/app/api/market/live/route"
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
  const [market, setMarket] = useState<LiveMarketPayload | null>(null)
  const [marketLoading, setMarketLoading] = useState(true)
  const [marketError, setMarketError] = useState<string | null>(null)
  const [telemetry, setTelemetry] = useState<PlatformTelemetry | null>(null)
  const [explorer, setExplorer] = useState<ExplorerState>({
    connected: false,
    balancePi: null,
    transactions: [],
    message: "No data yet - Connect Pi Wallet",
  })
  const [explorerLoading, setExplorerLoading] = useState(false)

  const executeMarketFetch = useCallback(async (force: boolean) => {
    if (force) setMarketLoading(true)
    const startedAt = Date.now()
    try {
      const url = force ? `/api/market/prices?refresh=1&t=${Date.now()}` : "/api/market/prices"
      const res = await fetch(url, { cache: "no-store" })
      if (!res.ok) {
        console.error(`[useLiveMarket] /api/market/prices returned HTTP ${res.status}`)
        setMarketError("Offline - Tap to Retry")
        return
      }
      const data: LiveMarketPayload = await res.json()
      // Normalize client latency if server returned cached 0ms
      if (!data.latencyMs) {
        data.latencyMs = Date.now() - startedAt
      }
      setMarket(data)
      if (data.status === "OFFLINE" || data.pi?.price === null) {
        console.error("[useLiveMarket] Market feed OFFLINE:", data.error || data.piSource)
        setMarketError("Offline - Tap to Retry")
      } else {
        setMarketError(null)
      }
    } catch (err) {
      console.error("[useLiveMarket] Failed to fetch /api/market/prices:", err)
      setMarketError("Offline - Tap to Retry")
    } finally {
      setMarketLoading(false)
    }
  }, [])

  const refreshMarket = useCallback(() => {
    return executeMarketFetch(false)
  }, [executeMarketFetch])

  const retryMarket = useCallback(() => {
    return executeMarketFetch(true)
  }, [executeMarketFetch])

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
        message: isDemoMode
          ? "DEMO - NOT REAL MONEY"
          : "No data yet - Connect Pi Wallet",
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
    market,
    marketLoading,
    marketError,
    telemetry,
    explorer,
    explorerLoading,
    refreshMarket,
    retryMarket,
    refreshTelemetry,
    refreshExplorer,
  }
}
