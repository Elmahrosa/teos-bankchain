import { type NextRequest, NextResponse } from "next/server"
import {
  createFounderSessionCookie,
  FOUNDER_SESSION_COOKIE,
  FOUNDER_SESSION_MAX_AGE,
} from "@/lib/founder-session"
import { PI_SESSION_COOKIE, verifyPiSessionCookie } from "@/lib/pi-auth-session"
import {
  isFounderPiIdentity,
  isFounderPinConfigured,
  verifyOrClaimFounderPin,
} from "@/lib/pi-profiles"
import { insertSupabaseRow } from "@/lib/supabase-bridge"

const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000
const RATE_LIMIT_MAX_ATTEMPTS = 5
const attemptsByIp = new Map<string, number[]>()

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for")
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown"
  return request.headers.get("x-real-ip")?.trim() || "unknown"
}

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

export async function GET(request: NextRequest) {
  const piCookie = request.cookies.get(PI_SESSION_COOKIE)?.value
  const piSession = await verifyPiSessionCookie(piCookie)

  if (!piSession) {
    return NextResponse.json({
      piAuthenticated: false,
      isFounderIdentity: false,
      pinConfigured: isFounderPinConfigured(),
    })
  }

  const matchesFounder = isFounderPiIdentity(piSession.username, piSession.uid)
  return NextResponse.json({
    piAuthenticated: true,
    piUsername: piSession.username,
    isFounderIdentity: matchesFounder,
    pinConfigured: isFounderPinConfigured(),
  })
}

export async function POST(request: NextRequest) {
  if (isRateLimited(getClientIp(request))) {
    return NextResponse.json(
      { error: "Too many attempts. Try again later." },
      { status: 429, headers: { "Retry-After": "900" } },
    )
  }

  try {
    const body = await request.json()

    // Strict Pi Core Team compliance: block Email, Password, and Google login
    if (body?.email || body?.password || body?.username || body?.provider === "google") {
      return NextResponse.json(
        { error: "Founder Email/Password/Google login is removed. Login with Pi Wallet + Founder 2FA." },
        { status: 400 },
      )
    }

    const piCookie = request.cookies.get(PI_SESSION_COOKIE)?.value
    const piSession = await verifyPiSessionCookie(piCookie)

    if (!piSession) {
      return NextResponse.json(
        { error: "Connect your Pi Wallet first before unlocking Founder Dashboard." },
        { status: 401 },
      )
    }

    const secret = process.env.SESSION_SECRET
    if (!secret) {
      return NextResponse.json({ error: "Server not configured (SESSION_SECRET missing)" }, { status: 500 })
    }

    if (!isFounderPiIdentity(piSession.username, piSession.uid)) {
      await insertSupabaseRow("audit_trail", {
        actor_id: piSession.uid,
        actor_role: piSession.role,
        event_type: "unauthorized_founder_access",
        resource_id: "/founder-dashboard",
        action_summary: `Blocked unauthorized Founder access attempt by @${piSession.username}`,
        prev_hash: "0".repeat(64),
        entry_hash: `${Date.now().toString(16)}_unauth_${piSession.uid}`.padEnd(64, "0").slice(0, 64),
      })
      return NextResponse.json(
        {
          error: "Access denied. Pi identity does not match Founder credentials.",
          redirectUrl: "/client-dashboard",
        },
        { status: 403 },
      )
    }

    const method = body?.method === "pi_tx" ? "pi_tx" : "pin"
    if (method === "pi_tx") {
      const paymentId = typeof body?.paymentId === "string" ? body.paymentId.trim() : ""
      const txid = typeof body?.txid === "string" ? body.txid.trim() : ""
      if (!paymentId || !txid) {
        return NextResponse.json(
          { error: "Valid 0.001 Pi confirmation paymentId and txid are required." },
          { status: 400 },
        )
      }
      const piApiKey = process.env.PI_API_KEY
      if (piApiKey) {
        const verifyRes = await fetch(`https://api.minepi.com/v2/payments/${encodeURIComponent(paymentId)}`, {
          headers: { Authorization: `Key ${piApiKey}` },
          cache: "no-store",
        })
        if (!verifyRes.ok) {
          return NextResponse.json({ error: "Could not verify 0.001 Pi test confirmation." }, { status: 401 })
        }
        const payData = await verifyRes.json()
        if (Number(payData?.amount) < 0.001 || payData?.user_uid !== piSession.uid) {
          return NextResponse.json({ error: "0.001 Pi transaction ownership check failed." }, { status: 401 })
        }
      }
    } else {
      const pin = typeof body?.pin === "string" ? body.pin.trim() : ""
      const claimPin = Boolean(body?.claimPin)
      const check = verifyOrClaimFounderPin(pin, claimPin)
      if (!check.ok) {
        return NextResponse.json({ error: check.error || "Invalid Founder PIN" }, { status: 401 })
      }
    }

    const deviceFingerprint = request.headers.get("x-device-fingerprint") || "verified-pi-terminal"
    const cookie = await createFounderSessionCookie(secret, Date.now() + FOUNDER_SESSION_MAX_AGE * 1000)

    await insertSupabaseRow("audit_trail", {
      actor_id: piSession.uid,
      actor_role: "founder",
      event_type: "founder_2fa_unlocked",
      resource_id: "/founder-dashboard",
      action_summary: `Founder @${piSession.username} unlocked dashboard via ${method === "pi_tx" ? "0.001 Pi Tx" : "Founder 6-digit PIN"}`,
      prev_hash: "0".repeat(64),
      entry_hash: `${Date.now().toString(16)}_founder_${piSession.uid}`.padEnd(64, "0").slice(0, 64),
    })

    const res = NextResponse.json({
      success: true,
      redirectUrl: "/founder-dashboard",
      deviceFingerprint,
      mfaVerified: true,
      method,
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
