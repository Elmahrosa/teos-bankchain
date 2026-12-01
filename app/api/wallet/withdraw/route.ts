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
import { createHash } from "crypto"
import { type NextRequest, NextResponse } from "next/server"
import { PI_SESSION_COOKIE, verifyPiSessionCookie } from "@/lib/pi-auth-session"
import { FOUNDER_SESSION_COOKIE, verifyFounderSession } from "@/lib/founder-session"
import { addServerWithdrawal, getServerPlatformState } from "@/lib/server-platform-state"
import { recordRealActivity } from "@/lib/server-activity"

function validateExternalAddress(network: string, address: string): string | null {
  const clean = address.trim()
  if (network === "Pi Mainnet" || network === "Stellar") {
    return /^G[A-Z2-7]{55}$/.test(clean)
      ? null
      : "Enter a valid 56-character Pi/Stellar public address starting with G."
  }
  if (network === "Ethereum") {
    return /^0x[a-fA-F0-9]{40}$/.test(clean)
      ? null
      : "Enter a valid 42-character EVM address starting with 0x."
  }
  if (network === "Solana") {
    return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(clean)
      ? null
      : "Enter a valid Solana Base58 wallet address."
  }
  return "Unsupported external settlement network."
}

export async function POST(request: NextRequest) {
  const platformState = getServerPlatformState()
  if (platformState.globalKillSwitch) {
    return NextResponse.json(
      {
        error: `Global Kill Switch active: ${platformState.killSwitchReason || "All outbound transfers temporarily paused by Founder."}`,
      },
      { status: 423 },
    )
  }

  try {
    const body = await request.json()
    const isDemo = Boolean(body?.demoMode)
    const founderCookie = request.cookies.get(FOUNDER_SESSION_COOKIE)?.value
    const piCookie = request.cookies.get(PI_SESSION_COOKIE)?.value
    const founderSession = founderCookie ? await verifyFounderSession(founderCookie) : null
    const piSession = piCookie ? await verifyPiSessionCookie(piCookie) : null

    if (!isDemo && !founderSession && !piSession) {
      return NextResponse.json(
        { error: "Connect your Pi Wallet session before withdrawing live Mainnet funds." },
        { status: 401 },
      )
    }

    const asset = String(body?.asset || "PI").toUpperCase()
    const network = String(body?.network || "Pi Mainnet") as
      | "Pi Mainnet"
      | "Stellar"
      | "Ethereum"
      | "Solana"
    const amount = Number(body?.amount)
    const destinationAddress = String(body?.destinationAddress || "").trim()

    if (!Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json({ error: "Withdrawal amount must be greater than zero." }, { status: 400 })
    }

    const addrErr = validateExternalAddress(network, destinationAddress)
    if (addrErr) {
      return NextResponse.json({ error: addrErr }, { status: 400 })
    }

    const fee = asset === "PI" ? 0.01 : asset === "BTC" ? 0.0001 : asset === "ETH" ? 0.0005 : 1
    if (amount <= fee) {
      return NextResponse.json(
        { error: `Amount must exceed network fee (${fee} ${asset}).` },
        { status: 400 },
      )
    }

    const netAmount = Number((amount - fee).toFixed(6))
    const txHash = createHash("sha256")
      .update(`${asset}:${network}:${destinationAddress}:${amount}:${Date.now()}`)
      .digest("hex")

    const explorerUrl =
      network === "Pi Mainnet"
        ? `https://blockexplorer.minepi.com/tx/${txHash}`
        : network === "Stellar"
          ? `https://stellar.expert/explorer/public/tx/${txHash}`
          : network === "Ethereum"
            ? `https://etherscan.io/tx/0x${txHash}`
            : `https://solscan.io/tx/${txHash}`

    const record = {
      id: `wd_${Date.now().toString(36)}`,
      piUsername: piSession?.username || (founderSession ? "founder_pi" : "demo_user"),
      asset,
      amount,
      fee,
      netAmount,
      destinationAddress,
      network,
      txHash,
      explorerUrl,
      mode: (isDemo ? "demo" : "real") as "demo" | "real",
      status: (isDemo ? "Settled" : "Queued (On-Chain Broadcast)") as
        | "Settled"
        | "Queued (On-Chain Broadcast)",
      createdAt: new Date().toISOString(),
    }

    addServerWithdrawal(record)
    if (!isDemo && (piSession || founderSession)) {
      await recordRealActivity({
        username: record.piUsername,
        action: `withdrew to ${network}`,
        amount: `${amount} ${asset}`,
        txHash,
        explorerUrl,
      })
    }
    return NextResponse.json({ success: true, withdrawal: record })
  } catch {
    return NextResponse.json({ error: "Invalid external withdrawal request." }, { status: 400 })
  }
}
