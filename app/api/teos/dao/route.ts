import { type NextRequest, NextResponse } from "next/server"
import { PI_SESSION_COOKIE, verifyPiSessionCookie } from "@/lib/pi-auth-session"
import { recordRealActivity } from "@/lib/server-activity"
import { getServerPlatformState } from "@/lib/server-platform-state"
import {
  checkTeosRateLimit,
  createDaoProposalServer,
  creditUserIpoBalance,
  getTotalActiveStakedTeos,
  getUserIpoBalance,
  listDaoProposals,
  recordDaoVoteServer,
} from "@/lib/server-teos-store"
import {
  TEOS_MINT,
  TEOS_RPC,
  TEOS_SOLSCAN_URL,
  getTeosBalance,
  isValidSolanaAddress,
} from "@/lib/teos-contract"

export const dynamic = "force-dynamic"

const MIN_CREATE_PROPOSAL_TEOS = 10

async function computeVotingPower(username: string, solanaWallet: string) {
  const onChainRes =
    solanaWallet && isValidSolanaAddress(solanaWallet)
      ? await getTeosBalance(solanaWallet, TEOS_RPC)
      : null
  const onChainTeos = onChainRes?.available && onChainRes.balance !== null ? onChainRes.balance : 0
  const ipoBalance = getUserIpoBalance(username)
  const stakedTeos = getTotalActiveStakedTeos(username)
  const totalVotingPower = Number((onChainTeos + ipoBalance + stakedTeos).toFixed(4))
  return {
    onChainTeos,
    ipoBalance,
    stakedTeos,
    totalVotingPower,
    onChainError: onChainRes?.error || null,
  }
}

export async function GET(request: NextRequest) {
  const solanaWallet = request.nextUrl.searchParams.get("wallet")?.trim() || ""
  const piCookie = request.cookies.get(PI_SESSION_COOKIE)?.value
  const piSession = piCookie ? await verifyPiSessionCookie(piCookie) : null

  const proposals = listDaoProposals()
  const power = piSession
    ? await computeVotingPower(piSession.username, solanaWallet)
    : {
        onChainTeos: 0,
        ipoBalance: 0,
        stakedTeos: 0,
        totalVotingPower: 0,
        onChainError: solanaWallet && !isValidSolanaAddress(solanaWallet) ? "Invalid Solana Address" : null,
      }

  return NextResponse.json({
    mint: TEOS_MINT,
    solscanUrl: TEOS_SOLSCAN_URL,
    authenticated: Boolean(piSession),
    username: piSession?.username || null,
    minCreateProposalTeos: MIN_CREATE_PROPOSAL_TEOS,
    votingPower: power,
    proposals,
    globalKillSwitch: getServerPlatformState().globalKillSwitch,
  })
}

export async function POST(request: NextRequest) {
  const platformState = getServerPlatformState()
  if (platformState.globalKillSwitch) {
    return NextResponse.json(
      {
        error: `Global Kill Switch active: ${platformState.killSwitchReason || "DAO actions paused by Founder."}`,
      },
      { status: 423 },
    )
  }

  const piCookie = request.cookies.get(PI_SESSION_COOKIE)?.value
  const piSession = piCookie ? await verifyPiSessionCookie(piCookie) : null
  if (!piSession) {
    return NextResponse.json(
      { error: "Connect Pi Wallet before voting or submitting a DAO proposal." },
      { status: 401 },
    )
  }

  if (!checkTeosRateLimit(`dao:${piSession.uid}`, 10, 60_000)) {
    return NextResponse.json({ error: "Rate limit exceeded. Try again in 1 minute." }, { status: 429 })
  }

  try {
    const body = await request.json()
    const action = String(body?.action || "vote")
    const solanaWallet = String(body?.solanaWallet || "").trim()
    const power = await computeVotingPower(piSession.username, solanaWallet)

    if (action === "create") {
      const title = String(body?.title || "").trim()
      const description = String(body?.description || "").trim()
      if (!title || !description) {
        return NextResponse.json({ error: "Title and description are required." }, { status: 400 })
      }
      if (power.totalVotingPower < MIN_CREATE_PROPOSAL_TEOS) {
        return NextResponse.json(
          { error: `Need ${MIN_CREATE_PROPOSAL_TEOS} TEOS (Current verified TEOS: ${power.totalVotingPower})` },
          { status: 400 },
        )
      }

      // Lock 10 TEOS from DB IPO balance if available, or log on-chain verified stake commitment
      if (power.ipoBalance >= MIN_CREATE_PROPOSAL_TEOS) {
        creditUserIpoBalance(piSession.username, -MIN_CREATE_PROPOSAL_TEOS)
      }

      const txHash = `dao_prop_${Date.now().toString(36)}`
      const proposal = createDaoProposalServer({
        title,
        description,
        proposer: piSession.username,
        proposerTxHash: txHash,
      })

      await recordRealActivity({
        username: piSession.username,
        action: `created DAO proposal "${title.slice(0, 40)}"`,
        amount: "10 TEOS Governance",
        txHash,
        explorerUrl: TEOS_SOLSCAN_URL,
      })

      return NextResponse.json({ success: true, proposal })
    }

    if (action === "vote") {
      const proposalId = String(body?.proposalId || "")
      const vote = body?.vote === "NO" ? "NO" : "YES"
      if (power.totalVotingPower <= 0) {
        return NextResponse.json(
          { error: "Hold $TEOS (On-chain Solana, IPO, or Staked) to cast a DAO vote." },
          { status: 400 },
        )
      }

      const result = recordDaoVoteServer({
        proposalId,
        username: piSession.username,
        vote,
        weight: power.totalVotingPower,
      })
      if (!result.ok) {
        return NextResponse.json({ error: result.error || "Vote rejected." }, { status: 400 })
      }

      return NextResponse.json({
        success: true,
        proposal: result.proposal,
        weightUsed: power.totalVotingPower,
      })
    }

    return NextResponse.json({ error: "Invalid DAO action." }, { status: 400 })
  } catch {
    return NextResponse.json({ error: "Invalid DAO request payload." }, { status: 400 })
  }
}
