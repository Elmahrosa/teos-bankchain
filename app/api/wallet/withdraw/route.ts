import { type NextRequest, NextResponse } from "next/server.js"
import { PI_SESSION_COOKIE, verifyPiSessionCookie } from "@/lib/pi-auth-session"
import { onChainBroadcast } from "@/lib/withdrawal-broadcast"

const MAX_BODY_BYTES = 16 * 1024

// Demo mode is a server decision. A client cannot opt into it by sending
// body.demoMode, and it is never available in a production runtime.
export function isDemoModeAllowed(): boolean {
  return process.env.DEMO_MODE_ENABLED === "true" && process.env.NODE_ENV !== "production"
}

function parseAmount(value: unknown): number | null {
  if (typeof value !== "number" && typeof value !== "string") return null
  const amount = Number(value)
  return Number.isFinite(amount) && amount > 0 ? amount : null
}

export async function POST(request: NextRequest) {
  const session = await verifyPiSessionCookie(request.cookies.get(PI_SESSION_COOKIE)?.value)
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const declaredLength = Number(request.headers.get("content-length") || "0")
  if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "Request body too large" }, { status: 413 })
  }

  const rawBody = await request.text()
  if (new TextEncoder().encode(rawBody).byteLength > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "Request body too large" }, { status: 413 })
  }

  let body: Record<string, unknown>
  try {
    const parsed = JSON.parse(rawBody)
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("invalid body")
    body = parsed as Record<string, unknown>
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 })
  }

  const amount = parseAmount(body.amount)
  const destination = typeof body.destination === "string" ? body.destination.trim() : ""
  if (amount === null || !destination || destination.length > 128) {
    return NextResponse.json({ error: "Invalid withdrawal request" }, { status: 400 })
  }

  // Important: body.demoMode is advisory only. It must be combined with the
  // server flag, and the demo path returns before any broadcast code runs.
  const demoRequested = body.demoMode === true
  if (demoRequested && isDemoModeAllowed()) {
    return NextResponse.json({
      mode: "demo",
      status: "simulated",
      amount,
      destination,
      userId: session.uid,
    })
  }

  const idempotencyKey =
    typeof body.idempotencyKey === "string" && body.idempotencyKey.trim()
      ? body.idempotencyKey.trim()
      : `${session.uid}:${Date.now()}:${amount}:${destination}`

  try {
    const result = await onChainBroadcast.send({
      userId: session.uid,
      amount,
      destination,
      idempotencyKey,
    })
    return NextResponse.json({ mode: "live", status: "broadcast", txHash: result.txHash })
  } catch {
    return NextResponse.json({ error: "Withdrawal broadcast failed" }, { status: 502 })
  }
}
