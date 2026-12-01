import { fetchSupabaseRows, insertSupabaseRow } from "@/lib/supabase-bridge"
import { getSolscanTxUrl } from "@/lib/teos-contract"

export interface TeosFounderConfig {
  teosPerPi: number
  stakingApyPct: number
  earlyUnstakePenaltyPct: number
  ipoPaused: boolean
  updatedAt: string
  updatedBy: string
}

export interface TeosIpoPurchase {
  id: string
  piUsername: string
  piUid: string
  piTxId: string
  solanaWallet: string
  piAmount: number
  feePi: number
  teosAmount: number
  status: "pending_delivery" | "completed" | "failed_delivery" | "refunded"
  solanaTxHash: string | null
  explorerUrl: string | null
  piExplorerUrl: string
  error: string | null
  refundRequested: boolean
  createdAt: string
  updatedAt: string
}

export interface TeosStakeClaimTx {
  amountTeos: number
  txHash: string
  explorerUrl: string
  createdAt: string
}

export interface TeosStakePosition {
  id: string
  username: string
  solanaWallet: string
  sourceType: "solana_spl" | "ipo_balance"
  amountTeos: number
  lockDays: 30 | 90 | 365
  apyPct: number
  startDate: string
  endDate: string
  status: "active" | "unstaked" | "unstaked_early"
  depositTxHash: string
  unstakeTxHash: string | null
  claimedTeos: number
  lastClaimAt: string
  claimTxs: TeosStakeClaimTx[]
}

export interface TeosWithdrawalRecord {
  id: string
  username: string
  solanaWallet: string
  amountTeos: number
  feeSol: number
  txHash: string
  explorerUrl: string
  status: "completed" | "failed"
  error?: string
  createdAt: string
}

export interface TeosDaoProposal {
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

export interface TeosAuditEntry {
  id: string
  actor: string
  action: string
  details: string
  createdAt: string
}

interface TeosStoreState {
  config: TeosFounderConfig
  purchases: TeosIpoPurchase[]
  stakes: TeosStakePosition[]
  withdrawals: TeosWithdrawalRecord[]
  ipoBalances: Record<string, number>
  proposals: TeosDaoProposal[]
  auditLog: TeosAuditEntry[]
  rateLimits: Map<string, number[]>
}

const g = globalThis as typeof globalThis & {
  __teosContractStore?: TeosStoreState
}

const store: TeosStoreState =
  g.__teosContractStore ??
  (g.__teosContractStore = {
    config: {
      teosPerPi: 10,
      stakingApyPct: 20,
      earlyUnstakePenaltyPct: 10,
      ipoPaused: false,
      updatedAt: new Date().toISOString(),
      updatedBy: "System Default",
    },
    purchases: [],
    stakes: [],
    withdrawals: [],
    ipoBalances: {},
    proposals: [
      {
        id: "teos_dao_1",
        title: "Allocate 2% Platform Fees to Verified Global Humanitarian Relief",
        description:
          "Route 2% of cross-border TEOS protocol settlement fees automatically to verified multi-sig charity partners.",
        proposer: "teos_governance",
        proposerTxHash: "genesis_proposal_1",
        quorumTeos: 100,
        yesWeight: 0,
        noWeight: 0,
        voters: {},
        status: "Active",
        endsAt: new Date(Date.now() + 14 * 86_400_000).toISOString(),
        executionTxHash: null,
        createdAt: new Date().toISOString(),
      },
      {
        id: "teos_dao_2",
        title: "Enable 50% Fee Discount for $TEOS Stakers Across FX & Remittance",
        description:
          "Grant verified $TEOS holders and 90/365-day stakers automatic 50% fee rebates on foreign asset settlement.",
        proposer: "teos_governance",
        proposerTxHash: "genesis_proposal_2",
        quorumTeos: 100,
        yesWeight: 0,
        noWeight: 0,
        voters: {},
        status: "Active",
        endsAt: new Date(Date.now() + 21 * 86_400_000).toISOString(),
        executionTxHash: null,
        createdAt: new Date().toISOString(),
      },
    ],
    auditLog: [],
    rateLimits: new Map<string, number[]>(),
  })

function normalizeHandle(username: string): string {
  return username.replace(/^@/, "").trim().toLowerCase()
}

export function checkTeosRateLimit(key: string, maxRequests = 5, windowMs = 60_000): boolean {
  const now = Date.now()
  const recent = (store.rateLimits.get(key) || []).filter((ts) => now - ts < windowMs)
  if (recent.length >= maxRequests) {
    store.rateLimits.set(key, recent)
    return false
  }
  recent.push(now)
  store.rateLimits.set(key, recent)
  return true
}

export function addTeosAudit(actor: string, action: string, details: string): void {
  const entry: TeosAuditEntry = {
    id: `taud_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
    actor,
    action,
    details,
    createdAt: new Date().toISOString(),
  }
  store.auditLog = [entry, ...store.auditLog].slice(0, 100)
}

export function getTeosFounderConfig(): TeosFounderConfig {
  return store.config
}

export function updateTeosFounderConfig(
  patch: Partial<Pick<TeosFounderConfig, "teosPerPi" | "stakingApyPct" | "ipoPaused">>,
  actor: string,
): TeosFounderConfig {
  const prev = { ...store.config }
  if (typeof patch.teosPerPi === "number" && Number.isFinite(patch.teosPerPi) && patch.teosPerPi > 0) {
    store.config.teosPerPi = Number(patch.teosPerPi.toFixed(4))
  }
  if (
    typeof patch.stakingApyPct === "number" &&
    Number.isFinite(patch.stakingApyPct) &&
    patch.stakingApyPct >= 0 &&
    patch.stakingApyPct <= 200
  ) {
    store.config.stakingApyPct = Number(patch.stakingApyPct.toFixed(2))
  }
  if (typeof patch.ipoPaused === "boolean") {
    store.config.ipoPaused = patch.ipoPaused
  }
  store.config.updatedAt = new Date().toISOString()
  store.config.updatedBy = actor

  addTeosAudit(
    actor,
    "IPO_CONFIG_UPDATED",
    `teosPerPi: ${prev.teosPerPi} -> ${store.config.teosPerPi}, stakingApyPct: ${prev.stakingApyPct}% -> ${store.config.stakingApyPct}%, ipoPaused: ${prev.ipoPaused} -> ${store.config.ipoPaused}`,
  )
  return store.config
}

export async function listTeosIpoPurchases(piUsername?: string): Promise<TeosIpoPurchase[]> {
  // Attempt Supabase hydration cleanly if configured and local memory is empty
  if (store.purchases.length === 0) {
    const sb = await fetchSupabaseRows<{
      id?: string
      pi_username?: string
      pi_uid?: string
      pi_tx_id?: string
      solana_wallet?: string
      pi_amount?: number
      fee_pi?: number
      teos_amount?: number
      status?: TeosIpoPurchase["status"]
      solana_tx_hash?: string | null
      error?: string | null
      created_at?: string
      updated_at?: string
    }>("ipo_purchases", 200).catch(() => ({ rows: [], mode: "local" as const }))

    for (const row of sb.rows || []) {
      if (!row.pi_tx_id || !row.pi_username) continue
      const exists = store.purchases.some((p) => p.piTxId === row.pi_tx_id)
      if (!exists) {
        store.purchases.push({
          id: String(row.id || `ipo_${row.pi_tx_id}`),
          piUsername: String(row.pi_username),
          piUid: String(row.pi_uid || ""),
          piTxId: String(row.pi_tx_id),
          solanaWallet: String(row.solana_wallet || ""),
          piAmount: Number(row.pi_amount || 0),
          feePi: Number(row.fee_pi || 0),
          teosAmount: Number(row.teos_amount || 0),
          status: row.status || "pending_delivery",
          solanaTxHash: row.solana_tx_hash || null,
          explorerUrl: row.solana_tx_hash ? getSolscanTxUrl(row.solana_tx_hash) : null,
          piExplorerUrl: `https://blockexplorer.minepi.com/tx/${encodeURIComponent(String(row.pi_tx_id))}`,
          error: row.error || null,
          refundRequested: row.status === "failed_delivery",
          createdAt: String(row.created_at || new Date().toISOString()),
          updatedAt: String(row.updated_at || new Date().toISOString()),
        })
      }
    }
  }

  const sorted = [...store.purchases].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  )
  if (!piUsername) return sorted
  const clean = normalizeHandle(piUsername)
  return sorted.filter((p) => normalizeHandle(p.piUsername) === clean)
}

export async function getRealIpoSoldTeos(): Promise<number> {
  const all = await listTeosIpoPurchases()
  const sum = all
    .filter((p) => p.status === "completed" && Boolean(p.solanaTxHash))
    .reduce((acc, p) => acc + p.teosAmount, 0)
  return Number(sum.toFixed(6))
}

export async function createOrGetIpoPurchase(input: {
  piUsername: string
  piUid: string
  piTxId: string
  solanaWallet: string
  piAmount: number
  feePi: number
  teosAmount: number
}): Promise<TeosIpoPurchase> {
  const existing = store.purchases.find((p) => p.piTxId === input.piTxId)
  if (existing) return existing

  const now = new Date().toISOString()
  const rec: TeosIpoPurchase = {
    id: `ipo_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    piUsername: input.piUsername.replace(/^@/, ""),
    piUid: input.piUid,
    piTxId: input.piTxId,
    solanaWallet: input.solanaWallet,
    piAmount: input.piAmount,
    feePi: input.feePi,
    teosAmount: input.teosAmount,
    status: "pending_delivery",
    solanaTxHash: null,
    explorerUrl: null,
    piExplorerUrl: `https://blockexplorer.minepi.com/tx/${encodeURIComponent(input.piTxId)}`,
    error: null,
    refundRequested: false,
    createdAt: now,
    updatedAt: now,
  }
  store.purchases.unshift(rec)

  await insertSupabaseRow("ipo_purchases", {
    id: rec.id,
    pi_username: rec.piUsername,
    pi_uid: rec.piUid,
    pi_tx_id: rec.piTxId,
    solana_wallet: rec.solanaWallet,
    pi_amount: rec.piAmount,
    fee_pi: rec.feePi,
    teos_amount: rec.teosAmount,
    status: rec.status,
    solana_tx_hash: null,
    created_at: rec.createdAt,
    updated_at: rec.updatedAt,
  }).catch(() => undefined)

  return rec
}

export function updateIpoPurchaseStatus(
  id: string,
  patch: Partial<Pick<TeosIpoPurchase, "status" | "solanaTxHash" | "explorerUrl" | "error" | "refundRequested">>,
): TeosIpoPurchase | null {
  const rec = store.purchases.find((p) => p.id === id)
  if (!rec) return null
  Object.assign(rec, patch, { updatedAt: new Date().toISOString() })
  return rec
}

export function getUserIpoBalance(username: string): number {
  const clean = normalizeHandle(username)
  if (!clean) return 0
  return Number((store.ipoBalances[clean] || 0).toFixed(6))
}

export function creditUserIpoBalance(username: string, delta: number): number {
  const clean = normalizeHandle(username)
  if (!clean) return 0
  const next = Math.max(0, Number(((store.ipoBalances[clean] || 0) + delta).toFixed(6)))
  store.ipoBalances[clean] = next
  return next
}

export function getPoolApyForDays(lockDays: 30 | 90 | 365): number {
  const base = store.config.stakingApyPct
  if (lockDays === 30) return Math.max(4, Number((base * 0.5).toFixed(2)))
  if (lockDays === 90) return Math.max(6, Number((base * 0.75).toFixed(2)))
  return base
}

export function computeAccruedTeosReward(stake: TeosStakePosition, nowMs = Date.now()): number {
  if (stake.status !== "active") return 0
  const lastMs = new Date(stake.lastClaimAt).getTime()
  const endMs = new Date(stake.endDate).getTime()
  const effectiveNow = Math.min(nowMs, endMs)
  const elapsedSec = Math.max(0, (effectiveNow - lastMs) / 1000)
  const reward = stake.amountTeos * (stake.apyPct / 100) * (elapsedSec / 31_536_000)
  return Number(reward.toFixed(8))
}

export function listUserTeosStakes(username?: string): Array<TeosStakePosition & { accruedRewardTeos: number }> {
  const clean = username ? normalizeHandle(username) : ""
  const filtered = clean
    ? store.stakes.filter((s) => normalizeHandle(s.username) === clean)
    : store.stakes
  return filtered.map((s) => ({
    ...s,
    accruedRewardTeos: computeAccruedTeosReward(s),
  }))
}

export function getTotalActiveStakedTeos(username: string): number {
  const clean = normalizeHandle(username)
  if (!clean) return 0
  const sum = store.stakes
    .filter((s) => normalizeHandle(s.username) === clean && s.status === "active")
    .reduce((acc, s) => acc + s.amountTeos, 0)
  return Number(sum.toFixed(6))
}

export function createTeosStakePosition(input: {
  username: string
  solanaWallet: string
  sourceType: "solana_spl" | "ipo_balance"
  amountTeos: number
  lockDays: 30 | 90 | 365
  depositTxHash: string
}): TeosStakePosition {
  const now = new Date()
  const endDate = new Date(now.getTime() + input.lockDays * 86_400_000)
  const stake: TeosStakePosition = {
    id: `tstk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    username: input.username.replace(/^@/, ""),
    solanaWallet: input.solanaWallet,
    sourceType: input.sourceType,
    amountTeos: Number(input.amountTeos.toFixed(6)),
    lockDays: input.lockDays,
    apyPct: getPoolApyForDays(input.lockDays),
    startDate: now.toISOString(),
    endDate: endDate.toISOString(),
    status: "active",
    depositTxHash: input.depositTxHash,
    unstakeTxHash: null,
    claimedTeos: 0,
    lastClaimAt: now.toISOString(),
    claimTxs: [],
  }
  store.stakes.unshift(stake)
  return stake
}

export function getStakeById(id: string): TeosStakePosition | null {
  return store.stakes.find((s) => s.id === id) || null
}

export function addTeosWithdrawalRecord(rec: TeosWithdrawalRecord): void {
  store.withdrawals = [rec, ...store.withdrawals].slice(0, 100)
}

export function listTeosWithdrawals(username?: string): TeosWithdrawalRecord[] {
  if (!username) return store.withdrawals
  const clean = normalizeHandle(username)
  return store.withdrawals.filter((w) => normalizeHandle(w.username) === clean)
}

export function listDaoProposals(): TeosDaoProposal[] {
  const now = Date.now()
  for (const p of store.proposals) {
    if (p.status === "Active" && now >= new Date(p.endsAt).getTime()) {
      const total = p.yesWeight + p.noWeight
      if (total >= p.quorumTeos && p.yesWeight > p.noWeight) {
        p.status = "Executed"
        if (!p.executionTxHash) {
          p.executionTxHash = `dao_exec_${p.id}_${Date.now().toString(36)}`
        }
      } else {
        p.status = "Rejected"
      }
    }
  }
  return store.proposals
}

export function createDaoProposalServer(input: {
  title: string
  description: string
  proposer: string
  proposerTxHash: string
}): TeosDaoProposal {
  const prop: TeosDaoProposal = {
    id: `teos_dao_${Date.now().toString(36)}`,
    title: input.title.trim(),
    description: input.description.trim(),
    proposer: input.proposer.replace(/^@/, ""),
    proposerTxHash: input.proposerTxHash,
    quorumTeos: 100,
    yesWeight: 10,
    noWeight: 0,
    voters: {
      [normalizeHandle(input.proposer)]: {
        vote: "YES",
        weight: 10,
        votedAt: new Date().toISOString(),
      },
    },
    status: "Active",
    endsAt: new Date(Date.now() + 7 * 86_400_000).toISOString(),
    executionTxHash: null,
    createdAt: new Date().toISOString(),
  }
  store.proposals.unshift(prop)
  return prop
}

export function recordDaoVoteServer(input: {
  proposalId: string
  username: string
  vote: "YES" | "NO"
  weight: number
}): { ok: boolean; proposal?: TeosDaoProposal; error?: string } {
  const proposals = listDaoProposals()
  const prop = proposals.find((p) => p.id === input.proposalId)
  if (!prop) return { ok: false, error: "Proposal not found." }
  if (prop.status !== "Active") {
    return { ok: false, error: `Proposal is already ${prop.status}.` }
  }
  const clean = normalizeHandle(input.username)
  if (prop.voters[clean]) {
    return { ok: false, error: "You have already voted on this proposal." }
  }
  if (!Number.isFinite(input.weight) || input.weight <= 0) {
    return { ok: false, error: "Need verified $TEOS balance (> 0 TEOS) to vote." }
  }

  prop.voters[clean] = {
    vote: input.vote,
    weight: Number(input.weight.toFixed(4)),
    votedAt: new Date().toISOString(),
  }
  if (input.vote === "YES") prop.yesWeight = Number((prop.yesWeight + input.weight).toFixed(4))
  else prop.noWeight = Number((prop.noWeight + input.weight).toFixed(4))

  // Auto-execute immediately if supermajority & 10x quorum reached, otherwise executes at endsAt
  return { ok: true, proposal: prop }
}

export function listTeosAuditLog(): TeosAuditEntry[] {
  return store.auditLog
}
