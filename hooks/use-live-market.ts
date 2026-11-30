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
  const [telemetry, setTelemetry] = useState<PlatformTelemetry | null>(null)
  const [explorer, setExplorer] = useState<ExplorerState>({
    connected: false,
    balancePi: null,
    transactions: [],
    message: "No data yet - Connect Pi Wallet",
  })
  const [explorerLoading, setExplorerLoading] = useState(false)

  const refreshMarket = useCallback(async () => {
    try {
      const res = await fetch("/api/market/live", { cache: "no-store" })
      if (res.ok) {
        const data: LiveMarketPayload = await res.json()
        setMarket(data)
      }
    } catch {
      // handled gracefully in UI
    } finally {
      setMarketLoading(false)
    }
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
    } catch {
      // ignore transient network errors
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
    } catch {
      // keep previous state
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
    telemetry,
    explorer,
    explorerLoading,
    refreshMarket,
    refreshTelemetry,
    refreshExplorer,
  }
}
