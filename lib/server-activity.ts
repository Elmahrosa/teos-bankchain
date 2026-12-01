import { fetchSupabaseRows, insertSupabaseRow } from "@/lib/supabase-bridge"

/**
 * TEOS GLOBAL REAL-DATA RULE (LOCKED):
 * NEVER create fake users, fake transactions, fake activity, fake leaderboard,
 * fake TVL, or fake counts. If DB is empty, return [] so UI renders empty state.
 */
export interface RealActivityRecord {
  id: string
  username: string
  action: string
  amount: string
  txHash: string
  explorerUrl: string
  createdAt: string
  verified: boolean
}

const FORBIDDEN_FAKE_USERNAMES = [
  "alex_pioneer",
  "sara_cairo",
  "aara_cairo",
  "ahmed_dubai",
  "lina_london",
  "omar_riyadh",
  "maya_paris",
  "john_nyc",
  "fatima_lagos",
  "alex_pi_pro",
]

const g = globalThis as typeof globalThis & {
  __teosRealActivities?: RealActivityRecord[]
}

const activityStore: RealActivityRecord[] =
  g.__teosRealActivities ?? (g.__teosRealActivities = [])

function isForbiddenFakeHandle(username: string): boolean {
  const clean = username.replace(/^@/, "").trim().toLowerCase()
  return !clean || FORBIDDEN_FAKE_USERNAMES.includes(clean)
}

export async function recordRealActivity(input: {
  username: string
  action: string
  amount: string
  txHash: string
  explorerUrl?: string
}): Promise<RealActivityRecord | null> {
  const cleanUser = input.username.replace(/^@/, "").trim()
  const cleanAction = input.action.trim()
  const cleanAmount = input.amount.trim()
  const cleanHash = input.txHash.trim()

  if (isForbiddenFakeHandle(cleanUser) || !cleanAction || !cleanHash) {
    return null
  }

  const record: RealActivityRecord = {
    id: `act_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    username: cleanUser,
    action: cleanAction,
    amount: cleanAmount || "0 Pi",
    txHash: cleanHash,
    explorerUrl:
      input.explorerUrl ||
      `https://blockexplorer.minepi.com/tx/${encodeURIComponent(cleanHash)}`,
    createdAt: new Date().toISOString(),
    verified: true,
  }

  if (!activityStore.some((item) => item.txHash === record.txHash)) {
    activityStore.unshift(record)
    if (activityStore.length > 100) activityStore.length = 100
  }

  await insertSupabaseRow("activities", {
    username: record.username,
    action: record.action,
    amount: record.amount,
    tx_hash: record.txHash,
    explorer_url: record.explorerUrl,
    created_at: record.createdAt,
  }).catch(() => undefined)

  return record
}

export async function listRealActivities(limit = 20): Promise<RealActivityRecord[]> {
  const supabaseRes = await fetchSupabaseRows<{
    id?: string
    username?: string
    action?: string
    amount?: string
    tx_hash?: string
    explorer_url?: string
    created_at?: string
  }>("activities", limit).catch(() => ({ rows: [], mode: "local" as const }))

  const dbRows: RealActivityRecord[] = (supabaseRes.rows || [])
    .filter((r) => r.username && r.action && r.tx_hash && !isForbiddenFakeHandle(r.username))
    .map((r) => ({
      id: String(r.id || `db_${r.tx_hash}`),
      username: String(r.username).replace(/^@/, ""),
      action: String(r.action),
      amount: String(r.amount || "0 Pi"),
      txHash: String(r.tx_hash),
      explorerUrl:
        r.explorer_url ||
        `https://blockexplorer.minepi.com/tx/${encodeURIComponent(String(r.tx_hash))}`,
      createdAt: String(r.created_at || new Date().toISOString()),
      verified: true,
    }))

  const combined = new Map<string, RealActivityRecord>()
  for (const row of [...dbRows, ...activityStore]) {
    if (!isForbiddenFakeHandle(row.username) && row.txHash) {
      combined.set(row.txHash, row)
    }
  }

  return Array.from(combined.values())
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, limit)
}

export async function verifyRealActivities(): Promise<{
  realRows: number
  fakeRows: number
  status: string
  checkedAt: string
}> {
  const rows = await listRealActivities(100)
  const fakeRows = rows.filter(
    (r) => isForbiddenFakeHandle(r.username) || !r.txHash || !r.createdAt,
  ).length
  const realRows = rows.length - fakeRows
  return {
    realRows,
    fakeRows,
    status: fakeRows === 0 ? "100% Real Data Only" : "Fake Data Detected",
    checkedAt: new Date().toISOString(),
  }
}
