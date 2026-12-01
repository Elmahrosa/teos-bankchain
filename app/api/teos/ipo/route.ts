import { type NextRequest, NextResponse } from "next/server"
import { PI_SESSION_COOKIE, verifyPiSessionCookie } from "@/lib/pi-auth-session"
import { recordRealActivity } from "@/lib/server-activity"
import { getServerPlatformState } from "@/lib/server-platform-state"
import {
  fetchPiTreasuryBalance,
  getConfiguredTreasuryWallets,
  sendTeosSplFromTreasury,
} from "@/lib/server-solana-spl"
import {
  checkTeosRateLimit,
  createOrGetIpoPurchase,
  getRealIpoSoldTeos,
  getTeosFounderConfig,
  getUserIpoBalance,
  listTeosIpoPurchases,
  updateIpoPurchaseStatus,
} from "@/lib/server-teos-store"
import {
  TEOS_MINT,
  TEOS_RPC,
  TEOS_SOLSCAN_URL,
  getTeosBalance,
  getTeosMetadata,
  isValidSolanaAddress,
} from "@/lib/teos-contract"

export const dynamic = "force-dynamic"

const PI_NETWORK_FEE_PI = 0.01

export async function GET(request: NextRequest) {
  const piCookie = request.cookies.get(PI_SESSION_COOKIE)?.value
  const piSession = piCookie ? await verifyPiSessionCookie(piCookie) : null

  const config = getTeosFounderConfig()
  const wallets = getConfiguredTreasuryWallets()
  const [metadata, soldTeos, allPurchases, treasuryTeos, piTreasury] = await Promise.all([
    getTeosMetadata(TEOS_RPC),
    getRealIpoSoldTeos(),
    listTeosIpoPurchases(piSession?.username),
    wallets.teosTreasuryWallet ? getTeosBalance(wallets.teosTreasuryWallet, TEOS_RPC) : Promise.resolve(null),
    fetchPiTreasuryBalance(wallets.piTreasuryWallet),
  ])

  // Real total supply from on-chain mint (never hardcoded)
  const totalSupply = metadata.totalSupply
  const remaining =
    totalSupply !== null ? Math.max(0, Number((totalSupply - soldTeos).toFixed(6))) : null
  const progressPct =
    totalSupply !== null && totalSupply > 0
      ? Number(Math.min(100, (soldTeos / totalSupply) * 100).toFixed(6))
      : 0

  return NextResponse.json({
    mint: TEOS_MINT,
    solscanUrl: TEOS_SOLSCAN_URL,
    config,
    metadata,
    sale: {
      teosPerPi: config.teosPerPi,
      piFeePi: PI_NETWORK_FEE_PI,
      totalSupply,
      soldTeos,
      remaining,
      progressPct,
      ipoPaused: config.ipoPaused,
      globalKillSwitch: getServerPlatformState().globalKillSwitch,
    },
    treasury: {
      teosTreasuryWallet: wallets.teosTreasuryWallet || null,
      teosTreasuryBalance: treasuryTeos?.balance ?? null,
      teosTreasuryAvailable: treasuryTeos?.available ?? false,
      piTreasuryWallet: wallets.piTreasuryWallet || null,
      piTreasuryBalance: piTreasury.balancePi,
      piTreasuryAvailable: piTreasury.available,
    },
    userPurchases: piSession ? allPurchases : [],
    userIpoBalance: piSession ? getUserIpoBalance(piSession.username) : 0,
  })
}

export async function POST(request: NextRequest) {
  const platformState = getServerPlatformState()
  if (platformState.globalKillSwitch) {
    return NextResponse.json(
      {
        error: `Global Kill Switch active: ${platformState.killSwitchReason || "All IPO purchases paused by Founder."}`,
      },
      { status: 423 },
    )
  }

  const config = getTeosFounderConfig()
  if (config.ipoPaused) {
    return NextResponse.json(
      { error: "TEOS Global IPO is currently paused by the Founder." },
      { status: 423 },
    )
  }

  const piCookie = request.cookies.get(PI_SESSION_COOKIE)?.value
  const piSession = piCookie ? await verifyPiSessionCookie(piCookie) : null
  if (!piSession) {
    return NextResponse.json(
      { error: "Authenticate with Pi Network before executing a live IPO purchase." },
      { status: 401 },
    )
  }

  if (!checkTeosRateLimit(`ipo:${piSession.uid}`, 5, 60_000)) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Please wait 1 minute between IPO orders." },
      { status: 429 },
    )
  }

  try {
    const body = await request.json()
    const piAmount = Number(body?.piAmount)
    const solanaWallet = String(body?.solanaWallet || "").trim()
    const piTxId = String(body?.piTxId || "").trim()

    if (!Number.isFinite(piAmount) || piAmount <= 0) {
      return NextResponse.json({ error: "Pi amount must be greater than zero." }, { status: 400 })
    }
    if (!isValidSolanaAddress(solanaWallet)) {
      return NextResponse.json({ error: "Invalid Solana Address" }, { status: 400 })
    }
    if (!piTxId || piTxId.length < 6) {
      return NextResponse.json(
        { error: "Verified Pi SDK payment Tx ID is required before TEOS delivery." },
        { status: 400 },
      )
    }

    const teosAmount = Number((piAmount * config.teosPerPi).toFixed(6))
    const purchase = await createOrGetIpoPurchase({
      piUsername: piSession.username,
      piUid: piSession.uid,
      piTxId,
      solanaWallet,
      piAmount,
      feePi: PI_NETWORK_FEE_PI,
      teosAmount,
    })

    if (purchase.status === "completed" && purchase.solanaTxHash) {
      return NextResponse.json({ success: true, purchase })
    }

    // Attempt real Solana Mainnet SPL delivery with up to 3 automatic retries
    const delivery = await sendTeosSplFromTreasury({
      toAddress: solanaWallet,
      amountTeos: teosAmount,
      maxRetries: 3,
    })

    if (delivery.ok && delivery.txHash) {
      const updated = updateIpoPurchaseStatus(purchase.id, {
        status: "completed",
        solanaTxHash: delivery.txHash,
        explorerUrl: delivery.explorerUrl || null,
        error: null,
        refundRequested: false,
      })

      await recordRealActivity({
        username: piSession.username,
        action: `bought ${teosAmount.toLocaleString()} $TEOS IPO on Solana`,
        amount: `${piAmount} Pi -> ${teosAmount.toLocaleString()} TEOS`,
        txHash: delivery.txHash,
        explorerUrl: delivery.explorerUrl,
      })

      return NextResponse.json({ success: true, purchase: updated })
    }

    // Delivery failed -> mark pending refund & notify founder cleanly without silent loss
    const updated = updateIpoPurchaseStatus(purchase.id, {
      status: "failed_delivery",
      error: delivery.error || "Solana SPL transfer failed.",
      refundRequested: true,
    })

    return NextResponse.json(
      {
        success: false,
        error: `Delivery failed, refund processing, Tx: ${piTxId}`,
        details: delivery.error,
        purchase: updated,
      },
      { status: 502 },
    )
  } catch {
    return NextResponse.json({ error: "Invalid IPO request payload." }, { status: 400 })
  }
}
