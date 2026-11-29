// Server-side in-memory store for cross-border settlements & Pi Developer API sandbox (10,000 free calls/month)

export interface ServerSettlementSession {
  id: string
  corridor: "EGP->PI->SAR"
  amountEgp: number
  bridgedPi: number
  deliveredSar: number
  feeUsd: number
  recipient: string
  step: "initiated" | "converted_to_pi" | "bridged" | "delivered"
  stepsTimeline: { step: string; label: string; timestamp: string; completed: boolean }[]
  txHash: string
  startedAtMs: number
  completedAtMs?: number
}

const globalSandbox = globalThis as typeof globalThis & {
  __teosSettlementSessions?: Map<string, ServerSettlementSession>
  __teosApiKeyUsage?: Map<string, { calls: number; resetMonth: string }>
}

const settlementSessions =
  globalSandbox.__teosSettlementSessions ??
  (globalSandbox.__teosSettlementSessions = new Map<string, ServerSettlementSession>())

const FREE_MONTHLY_LIMIT = 10_000
const apiKeyUsage =
  globalSandbox.__teosApiKeyUsage ??
  (globalSandbox.__teosApiKeyUsage = new Map<string, { calls: number; resetMonth: string }>())

export function checkDeveloperApiQuota(apiKey: string | null): {
  allowed: boolean
  callsUsed: number
  remaining: number
  environment: "sandbox" | "mainnet"
} {
  const key = (apiKey || "teos_sbx_public_demo").trim()
  const monthKey = new Date().toISOString().slice(0, 7)
  const record = apiKeyUsage.get(key) || { calls: 0, resetMonth: monthKey }
  if (record.resetMonth !== monthKey) {
    record.calls = 0
    record.resetMonth = monthKey
  }
  if (record.calls >= FREE_MONTHLY_LIMIT) {
    return {
      allowed: false,
      callsUsed: record.calls,
      remaining: 0,
      environment: key.startsWith("teos_live_") ? "mainnet" : "sandbox",
    }
  }
  record.calls += 1
  apiKeyUsage.set(key, record)
  return {
    allowed: true,
    callsUsed: record.calls,
    remaining: FREE_MONTHLY_LIMIT - record.calls,
    environment: key.startsWith("teos_live_") ? "mainnet" : "sandbox",
  }
}

export function saveSettlementSession(session: ServerSettlementSession) {
  if (settlementSessions.size > 500) {
    const firstKey = settlementSessions.keys().next().value
    if (firstKey) settlementSessions.delete(firstKey)
  }
  settlementSessions.set(session.id, session)
}

export function getSettlementSession(id: string): ServerSettlementSession | undefined {
  return settlementSessions.get(id)
}
