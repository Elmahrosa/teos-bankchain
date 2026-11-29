// Founder session signing/verification shared by the login route and middleware.
// Uses the Web Crypto API so the same code runs in Next.js Edge middleware.

export const FOUNDER_SESSION_COOKIE = "founder_session"
export const FOUNDER_SESSION_MAX_AGE = 8 * 60 * 60 // seconds

const SESSION_ROLE = "founder"
const SIGNATURE_BYTES = 32 // HMAC-SHA256
const encoder = new TextEncoder()
const decoder = new TextDecoder()

function toBase64Url(bytes: Uint8Array): string {
  let binary = ""
  for (const byte of bytes) {
    binary += String.fromCharCode(byte)
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
}

function fromBase64Url(value: string): Uint8Array | null {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) return null
  try {
    const base64 = value.replace(/-/g, "+").replace(/_/g, "/")
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4)
    const binary = atob(padded)
    return Uint8Array.from(binary, (char) => char.charCodeAt(0))
  } catch {
    return null
  }
}

// Compare every byte regardless of where the first mismatch occurs.
function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false
  let difference = 0
  for (let index = 0; index < a.length; index++) {
    difference |= a[index] ^ b[index]
  }
  return difference === 0
}

async function signPayload(secret: string, payload: string): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  )
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(payload))
  return new Uint8Array(signature)
}

export async function createFounderSessionCookie(secret: string, expiresAt: number): Promise<string> {
  const payload = toBase64Url(
    encoder.encode(JSON.stringify({ role: SESSION_ROLE, exp: expiresAt })),
  )
  const signature = await signPayload(secret, payload)
  return `${payload}.${toBase64Url(signature)}`
}

export async function verifyFounderSession(cookie: string | undefined): Promise<boolean> {
  if (!cookie) return false

  const secret = process.env.SESSION_SECRET
  if (!secret) return false // fail closed when the server is not configured

  const separator = cookie.indexOf(".")
  if (separator <= 0 || separator !== cookie.lastIndexOf(".")) return false

  const payload = cookie.slice(0, separator)
  const signaturePart = cookie.slice(separator + 1)
  const providedSignature = fromBase64Url(signaturePart)
  if (!providedSignature || providedSignature.length !== SIGNATURE_BYTES) return false

  const expectedSignature = await signPayload(secret, payload)
  if (!constantTimeEqual(expectedSignature, providedSignature)) return false

  const payloadBytes = fromBase64Url(payload)
  if (!payloadBytes) return false

  let session: unknown
  try {
    session = JSON.parse(decoder.decode(payloadBytes))
  } catch {
    return false
  }

  if (!session || typeof session !== "object") return false
  const { role, exp } = session as { role?: unknown; exp?: unknown }
  if (role !== SESSION_ROLE) return false
  if (typeof exp !== "number" || !Number.isFinite(exp) || Date.now() >= exp) return false

  return true
}
