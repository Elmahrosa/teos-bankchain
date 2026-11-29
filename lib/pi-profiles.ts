import { randomBytes, scryptSync, timingSafeEqual } from "crypto"
import { insertSupabaseRow } from "@/lib/supabase-bridge"
import type { PiSessionRole } from "@/lib/pi-auth-session"

export interface PiProfileRecord {
  pi_uid: string
  pi_username: string
  pi_wallet_address: string
  role: PiSessionRole
  kyc_status: "verified" | "pending" | "unverified"
  created_at: string
}

const FOUNDER_PIN_ENV_NAME = "FOUNDER_PIN_HASH"
// 16-byte hex salt, colon, 32-byte hex scrypt digest.
const SCRYPT_HASH_PATTERN = /^[0-9a-f]{32}:[0-9a-f]{64}$/i

type FounderPinConfigIssue = "missing" | "invalid-format"

const g = globalThis as typeof globalThis & {
  __teosPiProfiles?: Map<string, PiProfileRecord>
  __teosFounderPinWarningLogged?: boolean
}

const profileStore =
  g.__teosPiProfiles ?? (g.__teosPiProfiles = new Map<string, PiProfileRecord>())

function getFounderPinConfig(): { hash: string; valid: boolean } | null {
  const hash = process.env[FOUNDER_PIN_ENV_NAME]?.trim()
  if (!hash) return null
  return { hash, valid: SCRYPT_HASH_PATTERN.test(hash) }
}

function founderPinConfigIssue(): FounderPinConfigIssue | null {
  const config = getFounderPinConfig()
  if (!config) return "missing"
  return config.valid ? null : "invalid-format"
}

function warnFounderPinIssueOnce(issue: FounderPinConfigIssue): void {
  if (g.__teosFounderPinWarningLogged) return
  g.__teosFounderPinWarningLogged = true
  const detail =
    issue === "missing"
      ? `${FOUNDER_PIN_ENV_NAME} is not set`
      : `${FOUNDER_PIN_ENV_NAME} is not a scrypt hash in salt:derived format`
  console.warn(
    `[founder-access] ${detail}. Founder PIN access is disabled; ` +
      "set a valid value in the server environment.",
  )
}

const startupPinIssue = founderPinConfigIssue()
if (startupPinIssue) warnFounderPinIssueOnce(startupPinIssue)

function normalizeUsername(username: string): string {
  return username.trim().replace(/^@/, "").toLowerCase()
}

export function isFounderPiIdentity(piUsername: string, piUid: string): boolean {
  const configuredUser = process.env.FOUNDER_PI_USERNAME
  const configuredUid = process.env.FOUNDER_PI_UID
  if (!configuredUser || !configuredUid) return false
  return (
    normalizeUsername(piUsername) === normalizeUsername(configuredUser) &&
    piUid.trim() === configuredUid.trim()
  )
}

export function hashPinScrypt(pin: string, saltHex?: string): string {
  const salt = saltHex || randomBytes(16).toString("hex")
  const derived = scryptSync(pin, salt, 32).toString("hex")
  return `${salt}:${derived}`
}

export function verifyPinScrypt(pin: string, storedHash: string): boolean {
  if (!SCRYPT_HASH_PATTERN.test(storedHash)) return false
  const [salt, expectedHex] = storedHash.split(":")
  const derived = scryptSync(pin, salt, 32)
  const expected = Buffer.from(expectedHex, "hex")
  return derived.length === expected.length && timingSafeEqual(derived, expected)
}

export function isFounderPinConfigured(): boolean {
  const issue = founderPinConfigIssue()
  if (issue) warnFounderPinIssueOnce(issue)
  return issue === null
}

export function verifyFounderPin(pin: string): { ok: boolean; error?: string } {
  if (!/^\d{6}$/.test(pin)) {
    return { ok: false, error: "Founder PIN must be exactly 6 digits." }
  }

  const config = getFounderPinConfig()
  if (!config) {
    warnFounderPinIssueOnce("missing")
    return {
      ok: false,
      error: `Founder PIN is not configured. Set ${FOUNDER_PIN_ENV_NAME} to a scrypt salt:derived hash in the server environment.`,
    }
  }
  if (!config.valid) {
    warnFounderPinIssueOnce("invalid-format")
    return {
      ok: false,
      error: `${FOUNDER_PIN_ENV_NAME} must be a scrypt hash in salt:derived format (hex salt:hex digest); plain PIN values are not accepted.`,
    }
  }

  return verifyPinScrypt(pin, config.hash)
    ? { ok: true }
    : { ok: false, error: "Invalid Founder 6-digit PIN." }
}

async function fetchProfileFromSupabase(piUid: string): Promise<PiProfileRecord | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) return null

  try {
    const endpoint = `${url.replace(/\/$/, "")}/rest/v1/profiles?pi_uid=eq.${encodeURIComponent(piUid)}&select=*`
    const res = await fetch(endpoint, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      cache: "no-store",
    })
    if (!res.ok) return null
    const rows = (await res.json()) as PiProfileRecord[]
    return rows[0] || null
  } catch {
    return null
  }
}

export async function upsertPiProfile(input: {
  pi_uid: string
  pi_username: string
  pi_wallet_address: string
  kyc_status?: "verified" | "pending" | "unverified"
}): Promise<{ profile: PiProfileRecord; isNew: boolean }> {
  const normalizedUsername = normalizeUsername(input.pi_username)
  const existingMem = profileStore.get(input.pi_uid)
  const existingSupa = existingMem ? null : await fetchProfileFromSupabase(input.pi_uid)
  const existing = existingMem || existingSupa

  let resolvedRole: PiSessionRole = existing?.role || "user"
  if (isFounderPiIdentity(normalizedUsername, input.pi_uid)) {
    resolvedRole = "founder"
  } else if (resolvedRole === "founder") {
    // Safety guard: never leave stale founder role if env vars no longer match
    resolvedRole = "user"
  }

  const record: PiProfileRecord = {
    pi_uid: input.pi_uid,
    pi_username: normalizedUsername,
    pi_wallet_address: input.pi_wallet_address || existing?.pi_wallet_address || "",
    role: resolvedRole,
    kyc_status: input.kyc_status || existing?.kyc_status || "verified",
    created_at: existing?.created_at || new Date().toISOString(),
  }

  profileStore.set(record.pi_uid, record)

  // Mirror to Supabase `profiles` table (upsert via Prefer: resolution=merge-duplicates)
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (url && key) {
    try {
      const endpoint = `${url.replace(/\/$/, "")}/rest/v1/profiles?on_conflict=pi_uid`
      await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: key,
          Authorization: `Bearer ${key}`,
          Prefer: "resolution=merge-duplicates,return=minimal",
        },
        body: JSON.stringify(record),
      })
    } catch {
      // Non-blocking mirror fallback
    }
  }

  return { profile: record, isNew: !existing }
}

export async function assignAgentRoleByPiUsername(piUsername: string): Promise<PiProfileRecord> {
  const normalized = normalizeUsername(piUsername)
  if (!normalized || normalized.length < 2) {
    throw new Error("Valid Pi Username is required.")
  }
  if (
    process.env.FOUNDER_PI_USERNAME &&
    normalized === normalizeUsername(process.env.FOUNDER_PI_USERNAME)
  ) {
    throw new Error("Cannot overwrite Founder Pi account role.")
  }

  let target: PiProfileRecord | undefined
  for (const prof of profileStore.values()) {
    if (normalizeUsername(prof.pi_username) === normalized) {
      target = prof
      break
    }
  }

  if (!target) {
    target = {
      pi_uid: `pi_agent_${normalized}`,
      pi_username: normalized,
      pi_wallet_address: `G${normalized.toUpperCase().padEnd(8, "X").slice(0, 8)}...PIAGENT`,
      role: "agent",
      kyc_status: "verified",
      created_at: new Date().toISOString(),
    }
  } else {
    target = { ...target, role: "agent" }
  }

  profileStore.set(target.pi_uid, target)
  await insertSupabaseRow("profiles", target as unknown as Record<string, unknown>)
  return target
}

export function listPiProfiles(): PiProfileRecord[] {
  return Array.from(profileStore.values())
}
