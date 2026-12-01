import { type NextRequest, NextResponse } from "next/server"
import { PI_SESSION_COOKIE, verifyPiSessionCookie } from "@/lib/pi-auth-session"
import { recordRealActivity } from "@/lib/server-activity"
import { getServerPlatformState } from "@/lib/server-platform-state"
import { sendTeosSplFromTreasury } from "@/lib/server-solana-spl"
import {
  addTeosWithdrawalRecord,
  checkTeosRateLimit,
  creditUserIpoBalance,
  getUserIpoBalance,
  listTeosWithdrawals,
} from "@/lib/server-teos-store"
import { isValidSolanaAddress } from "@/lib/teos-contract"

export const dynamic = "force-dynamic"

const SOLANA_NETWORK_FEE_SOL = 0.000005

export async function GET(request: NextRequest) {
  const piCookie = request.cookies.get(PI_SESSION_COOKIE)?.value
  const piSession = piCookie ? await verifyPiSessionCookie(piCookie) : null
  return NextResponse.json({
    feeSol: SOLANA_NETWORK_FEE_SOL,
    ipoBalance: piSession ? getUserIpoBalance(piSession.username) : 0,
    withdrawals: piSession ? listTeosWithdrawals(piSession.username) : [],
  })
}

export async function POST(request: NextRequest) {
  const platformState = getServerPlatformState()
  if (platformState.globalKillSwitch) {
    return NextResponse.json(
      {
        error: `Global Kill Switch active: ${platformState.killSwitchReason || "TEOS withdrawals paused by Founder."}`,
      },
      { status: 423 },
    )
  }

  const piCookie = request.cookies.get(PI_SESSION_COOKIE)?.value
  const piSession = piCookie ? await verifyPiSessionCookie(piCookie) : null
  if (!piSession) {
    return NextResponse.json(
      { error: "Connect Pi Wallet before withdrawing $TEOS to an external Solana wallet." },
      { status: 401 },
    )
  }

  if (!checkTeosRateLimit(`withdraw_teos:${piSession.uid}`, 5, 60_000)) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Wait 1 minute before requesting another SPL withdrawal." },
      { status: 429 },
    )
  }

  try {
    const body = await request.json()
    const solanaWallet = String(body?.solanaWallet || "").trim()
    const amountTeos = Number(body?.amountTeos)

    if (!isValidSolanaAddress(solanaWallet)) {
      return NextResponse.json({ error: "Invalid Solana Address" }, { status: 400 })
    }
    if (!Number.isFinite(amountTeos) || amountTeos <= 0) {
      return NextResponse.json({ error: "Withdrawal amount must be greater than zero." }, { status: 400 })
    }

    const ipoBalance = getUserIpoBalance(piSession.username)
    if (ipoBalance < amountTeos) {
      return NextResponse.json(
        {
          error: `Insufficient DB IPO TEOS Balance (${ipoBalance.toLocaleString()} TEOS available). On-chain SPL tokens are already in your Solana wallet.`,
        },
        { status: 400 },
      )
    }

    // Deduct atomically before transfer and restore if transfer fails
    creditUserIpoBalance(piSession.username, -amountTeos)
    const sendRes = await sendTeosSplFromTreasury({
      toAddress: solanaWallet,
      amountTeos,
      maxRetries: 2,
    })

    if (!sendRes.ok || !sendRes.txHash) {
      creditUserIpoBalance(piSession.username, amountTeos)
      return NextResponse.json(
        { error: sendRes.error || "Solana SPL withdrawal failed." },
        { status: 502 },
      )
    }

    const record = {
      id: `twd_${Date.now().toString(36)}`,
      username: piSession.username,
      solanaWallet,
      amountTeos,
      feeSol: SOLANA_NETWORK_FEE_SOL,
      txHash: sendRes.txHash,
      explorerUrl: sendRes.explorerUrl!,
      status: "completed" as const,
      createdAt: new Date().toISOString(),
    }
    addTeosWithdrawalRecord(record)

    await recordRealActivity({
      username: piSession.username,
      action: `withdrew ${amountTeos.toLocaleString()} $TEOS to Solana wallet`,
      amount: `${amountTeos.toLocaleString()} TEOS`,
      txHash: sendRes.txHash,
      explorerUrl: sendRes.explorerUrl,
    })

    return NextResponse.json({
      success: true,
      withdrawal: record,
      remainingIpoBalance: getUserIpoBalance(piSession.username),
    })
  } catch {
    return NextResponse.json({ error: "Invalid withdrawal request." }, { status: 400 })
  }
}
