import { listPiProfiles } from "@/lib/pi-profiles"

export interface ExternalWithdrawalRecord {
  id: string
  piUsername: string
  asset: string
  amount: number
  fee: number
  netAmount: number
  destinationAddress: string
  network: "Pi Mainnet" | "Stellar" | "Ethereum" | "Solana"
  txHash: string
  explorerUrl: string
  mode: "real" | "demo"
  status: "Settled" | "Queued (On-Chain Broadcast)" | "Blocked"
  createdAt: string
}

interface PlatformRuntimeState {
  globalKillSwitch: boolean
  killSwitchReason: string
  killSwitchUpdatedAt: string | null
  activeVisitors: Set<string>
  withdrawals: ExternalWithdrawalRecord[]
  totalSettledPi: number
  lastHeartbeatAt: string
}

const g = globalThis as typeof globalThis & {
  __teosServerPlatformState?: PlatformRuntimeState
}

const state: PlatformRuntimeState =
  g.__teosServerPlatformState ??
  (g.__teosServerPlatformState = {
    globalKillSwitch: false,
    killSwitchReason: "",
    killSwitchUpdatedAt: null,
    activeVisitors: new Set<string>(),
    withdrawals: [],
    totalSettledPi: 0,
    lastHeartbeatAt: new Date().toISOString(),
  })

export function getServerPlatformState(): PlatformRuntimeState {
  return state
}

export function setServerKillSwitch(paused: boolean, reason?: string): PlatformRuntimeState {
  state.globalKillSwitch = paused
  state.killSwitchReason = paused ? reason?.trim() || "Paused by Founder God Mode" : ""
  state.killSwitchUpdatedAt = new Date().toISOString()
  return state
}

export function recordVisitorPing(visitorId: string): number {
  if (visitorId) state.activeVisitors.add(visitorId)
  state.lastHeartbeatAt = new Date().toISOString()
  return state.activeVisitors.size
}

export function addServerWithdrawal(rec: ExternalWithdrawalRecord): void {
  state.withdrawals = [rec, ...state.withdrawals].slice(0, 100)
  if (rec.mode === "real" && rec.asset === "PI") {
    state.totalSettledPi = Number((state.totalSettledPi + rec.amount).toFixed(4))
  }
}

export function getRealPlatformTelemetry() {
  const profiles = listPiProfiles()
  const userCount = profiles.length
  const countrySet = new Set<string>()
  if (userCount > 0) {
    countrySet.add("Global Pi Network")
  }
  return {
    realUserCount: userCount,
    realCountryCount: countrySet.size,
    realTvlPi: state.totalSettledPi,
    activeVisitors: state.activeVisitors.size,
    globalKillSwitch: state.globalKillSwitch,
    killSwitchReason: state.killSwitchReason,
    killSwitchUpdatedAt: state.killSwitchUpdatedAt,
    integrations: {
      piApiConfigured: Boolean(process.env.PI_API_KEY),
      geminiAiConfigured: Boolean(process.env.GEMINI_API_KEY),
      exchangeApiConfigured: Boolean(process.env.BINANCE_API_KEY && process.env.BINANCE_API_SECRET),
      travelApiConfigured: Boolean(process.env.AMADEUS_API_KEY),
      mapsApiConfigured: Boolean(process.env.GOOGLE_MAPS_API_KEY),
    },
    updatedAt: new Date().toISOString(),
  }
}
