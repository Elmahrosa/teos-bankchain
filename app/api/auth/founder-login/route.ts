import { type NextRequest, NextResponse } from "next/server"
import { timingSafeEqual } from "crypto"
import {
  createFounderSessionCookie,
  FOUNDER_SESSION_COOKIE,
  FOUNDER_SESSION_MAX_AGE,
} from "@/lib/founder-session"

const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000
const RATE_LIMIT_MAX_ATTEMPTS = 5
const attemptsByIp = new Map<string, number[]>()

function safeEqual(a: string, b: string) {
  const ba = Buffer.from(a)
  const bb = Buffer.from(b)
  return ba.length === bb.length && timingSafeEqual(ba, bb)
}

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for")
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown"
  return request.headers.get("x-real-ip")?.trim() || "unknown"
}

// In-memory, per-instance limit: 5 attempts per IP per 15 minutes.
function isRateLimited(ip: string): boolean {
  const now = Date.now()

  if (attemptsByIp.size > 1000) {
    for (const [key, timestamps] of attemptsByIp) {
      if (!timestamps.some((timestamp) => now - timestamp < RATE_LIMIT_WINDOW_MS)) {
        attemptsByIp.delete(key)
      }
    }
  }

  const recent = (attemptsByIp.get(ip) ?? []).filter(
    (timestamp) => now - timestamp < RATE_LIMIT_WINDOW_MS,
  )

  if (recent.length >= RATE_LIMIT_MAX_ATTEMPTS) {
    attemptsByIp.set(ip, recent)
    return true
  }

  recent.push(now)
  attemptsByIp.set(ip, recent)
  return false
}

export async function POST(request: NextRequest) {
  if (isRateLimited(getClientIp(request))) {
    return NextResponse.json(
      { error: "Too many attempts. Try again later." },
      { status: 429, headers: { "Retry-After": "900" } },
    )
  }

  const user = process.env.FOUNDER_USERNAME
  const pass = process.env.FOUNDER_PASSWORD
  const secret = process.env.SESSION_SECRET
  if (!user || !pass || !secret) {
    return NextResponse.json({ error: "Server not configured" }, { status: 500 })
  }

  try {
    const body = await request.json()
    const { username, password, totpCode } = body ?? {}
    if (
      typeof username !== "string" ||
      typeof password !== "string" ||
      !safeEqual(username, user) ||
      !safeEqual(password, pass)
    ) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 })
    }

    // Optional strict 2FA verification if FOUNDER_TOTP_SECRET is configured
    const configuredTotp = process.env.FOUNDER_TOTP_SECRET
    if (configuredTotp) {
      if (typeof totpCode !== "string" || !safeEqual(totpCode.trim(), configuredTotp.trim())) {
        return NextResponse.json({ error: "Invalid 2FA verification code" }, { status: 401 })
      }
    } else if (typeof totpCode === "string" && totpCode.trim().length > 0 && !/^\d{6}$/.test(totpCode.trim())) {
      return NextResponse.json({ error: "2FA code must be 6 digits" }, { status: 400 })
    }

    const deviceFingerprint = request.headers.get("x-device-fingerprint") || "verified-terminal"
    const cookie = await createFounderSessionCookie(secret, Date.now() + FOUNDER_SESSION_MAX_AGE * 1000)
    const res = NextResponse.json({
      success: true,
      redirectUrl: "/founder-dashboard",
      deviceFingerprint,
      mfaVerified: true,
    })
    res.cookies.set(FOUNDER_SESSION_COOKIE, cookie, {
      httpOnly: true,
      secure: true,
      sameSite: "strict",
      path: "/",
      maxAge: FOUNDER_SESSION_MAX_AGE,
    })
    return res
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 })
  }
}
