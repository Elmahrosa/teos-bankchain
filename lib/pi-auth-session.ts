// Signed httpOnly cookie helpers for Pi Network Pioneer sessions.
// Pi access tokens are never placed in the cookie payload: they are used only
// server-side while authenticating and are not persisted in client-held data.

export const PI_SESSION_COOKIE = "teos_pi_session"
export const PI_SESSION_MAX_AGE = 24 * 60 * 60 // 24 hours in seconds

export type PiSessionRole =
  | "user"
  | "agent"
  | "founder"
  | "bank_admin"
  | "compliance_officer"
  | "operations"

export interface PiSessionPayload {
  uid: string
  username: string
  walletAddress: string
  role: PiSessionRole
  kycStatus: "verified" | "pending" | "unverified"
  exp: number
}

const encoder = new TextEncoder()
const decoder = new TextDecoder()

// There is no generated/ephemeral fallback secret. Without SESSION_SECRET no
// Pi session cookie can be issued or accepted.
function getConfiguredSigningSecret(): string | null {
  return process.env.SESSION_SECRET?.trim() || null
}

function requireSigningSecret(): string {
  const secret = getConfiguredSigningSecret()
  if (!secret) {
    throw new Error(
      "[pi-auth-session] SESSION_SECRET is not configured; Pi session cookies are disabled (fail closed).",
    )
  }
  return secret
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = ""
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
}

function fromBase64Url(value: string): Uint8Array | null {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) return null
  try {
    const base64 = value.replace(/-/g, "+").replace(/_/g, "/")
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4)
    const binary = atob(padded)
    return Uint8Array.from(binary, (c) => c.charCodeAt(0))
  } catch {
    return null
  }
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i]
  return diff === 0
}

async function signPayload(secret: string, payload: string): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  )
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(payload))
  return new Uint8Array(sig)
}

export async function createPiSessionCookie(session: Omit<PiSessionPayload, "exp">): Promise<string> {
  // Build the payload field by field. A spread would copy unknown runtime
  // properties (for example a stray piAccessToken) into a client-held cookie.
  const full: PiSessionPayload = {
    uid: session.uid,
    username: session.username,
    walletAddress: session.walletAddress,
    role: session.role,
    kycStatus: session.kycStatus,
    exp: Date.now() + PI_SESSION_MAX_AGE * 1000,
  }
  const encoded = toBase64Url(encoder.encode(JSON.stringify(full)))
  const sig = await signPayload(requireSigningSecret(), encoded)
  return `${encoded}.${toBase64Url(sig)}`
}

export async function verifyPiSessionCookie(cookie: string | undefined): Promise<PiSessionPayload | null> {
  const secret = getConfiguredSigningSecret()
  if (!cookie || !secret) return null
  const sep = cookie.indexOf(".")
  if (sep <= 0 || sep !== cookie.lastIndexOf(".")) return null

  const payload = cookie.slice(0, sep)
  const sigPart = cookie.slice(sep + 1)
  const providedSig = fromBase64Url(sigPart)
  if (!providedSig || providedSig.length !== 32) return null

  const expectedSig = await signPayload(secret, payload)
  if (!constantTimeEqual(expectedSig, providedSig)) return null

  const bytes = fromBase64Url(payload)
  if (!bytes) return null

  try {
    const parsed = JSON.parse(decoder.decode(bytes)) as Partial<PiSessionPayload>
    if (
      !parsed ||
      typeof parsed.uid !== "string" ||
      typeof parsed.username !== "string" ||
      typeof parsed.exp !== "number" ||
      Date.now() >= parsed.exp
    ) {
      return null
    }
    return {
      uid: parsed.uid,
      username: parsed.username,
      walletAddress: typeof parsed.walletAddress === "string" ? parsed.walletAddress : "",
      role: parsed.role || "user",
      kycStatus: parsed.kycStatus || "pending",
      exp: parsed.exp,
    }
  } catch {
    return null
  }
}
