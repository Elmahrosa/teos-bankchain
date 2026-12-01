import { type NextRequest, NextResponse } from "next/server"
import { PI_SESSION_COOKIE, verifyPiSessionCookie } from "@/lib/pi-auth-session"
import { recordRealActivity } from "@/lib/server-activity"
import { getServerPlatformState } from "@/lib/server-platform-state"
import {
  getConfiguredTreasuryWallets,
  sendTeosSplFromTreasury,
  verifySolanaTxSignature,
} from "@/lib/server-solana-spl"
import {
  checkTeosRateLimit,
  computeAccruedTeosReward,
  createTeosStakePosition,
  creditUserIpoBalance,
  getPoolApyForDays,
  getStakeById,
  getTeosFounderConfig,
  getUserIpoBalance,
  listUserTeosStakes,
} from "@/lib/server-teos-store"
import { isValidSolanaAddress } from "@/lib/teos-contract"

export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
  const piCookie = request.cookies.get(PI_SESSION_COOKIE)?.value
  const piSession = piCookie ? await verifyPiSessionCookie(piCookie) : null
  const config = getTeosFounderConfig()
  const wallets = getConfiguredTreasuryWallets()

  const pools = ([30, 90, 365] as const).map((days) => ({
    lockDays: days,
    apyPct: getPoolApyForDays(days),
    earlyUnstakePenaltyPct: config.earlyUnstakePenaltyPct,
  }))

  const stakes = piSession ? listUserTeosStakes(piSession.username) : []
  const totalStaked = stakes
    .filter((s) => s.status === "active")
    .reduce((sum, s) => sum + s.amountTeos, 0)
  const totalAccrued = stakes.reduce((sum, s) => sum + s.accruedRewardTeos, 0)

  return NextResponse.json({
    authenticated: Boolean(piSession),
    stakingVaultAddress: wallets.teosStakingVault || null,
    earlyUnstakePenaltyPct: config.earlyUnstakePenaltyPct,
    pools,
    stakes,
    totals: {
      stakedTeos: Number(totalStaked.toFixed(6)),
      accruedRewardTeos: Number(totalAccrued.toFixed(8)),
      ipoBalanceTeos: piSession ? getUserIpoBalance(piSession.username) : 0,
    },
    globalKillSwitch: getServerPlatformState().globalKillSwitch,
  })
}

export async function POST(request: NextRequest) {
  const platformState = getServerPlatformState()
  if (platformState.globalKillSwitch) {
    return NextResponse.json(
      {
        error: `Global Kill Switch active: ${platformState.killSwitchReason || "Staking actions paused by Founder."}`,
      },
      { status: 423 },
    )
  }

  const piCookie = request.cookies.get(PI_SESSION_COOKIE)?.value
  const piSession = piCookie ? await verifyPiSessionCookie(piCookie) : null
  if (!piSession) {
    return NextResponse.json(
      { error: "Connect Pi Wallet before staking or claiming $TEOS." },
      { status: 401 },
    )
  }

  if (!checkTeosRateLimit(`stake:${piSession.uid}`, 8, 60_000)) {
    return NextResponse.json({ error: "Rate limit exceeded. Please wait 1 minute." }, { status: 429 })
  }

  try {
    const body = await request.json()
    const action = String(body?.action || "stake")
    const config = getTeosFounderConfig()

    if (action === "stake") {
      const sourceType = body?.sourceType === "solana_spl" ? "solana_spl" : "ipo_balance"
      const amountTeos = Number(body?.amountTeos)
      const lockDaysRaw = Number(body?.lockDays)
      const lockDays: 30 | 90 | 365 = lockDaysRaw === 30 ? 30 : lockDaysRaw === 365 ? 365 : 90
      const solanaWallet = String(body?.solanaWallet || "").trim()
      const depositTxHash = String(body?.depositTxHash || "").trim()

      if (!Number.isFinite(amountTeos) || amountTeos <= 0) {
        return NextResponse.json({ error: "Stake amount must be greater than zero." }, { status: 400 })
      }
      if (!isValidSolanaAddress(solanaWallet)) {
        return NextResponse.json(
          { error: "Enter a valid Solana wallet address to receive staking rewards." },
          { status: 400 },
        )
      }

      if (sourceType === "solana_spl") {
        const verif = await verifySolanaTxSignature(depositTxHash)
        if (!verif.verified) {
          return NextResponse.json(
            {
              error:
                verif.error ||
                "Deposit SPL tokens to the TEOS Staking Vault and provide the confirmed Solana Tx signature.",
            },
            { status: 400 },
          )
        }
      } else {
        const ipoBal = getUserIpoBalance(piSession.username)
        if (ipoBal < amountTeos) {
          return NextResponse.json(
            { error: `Insufficient IPO DB Balance (${ipoBal} TEOS available).` },
            { status: 400 },
          )
        }
        creditUserIpoBalance(piSession.username, -amountTeos)
      }

      const stake = createTeosStakePosition({
        username: piSession.username,
        solanaWallet,
        sourceType,
        amountTeos,
        lockDays,
        depositTxHash: depositTxHash || `ipo_lock_${Date.now().toString(36)}`,
      })

      await recordRealActivity({
        username: piSession.username,
        action: `locked ${amountTeos.toLocaleString()} $TEOS (${lockDays}d Vault)`,
        amount: `${amountTeos.toLocaleString()} TEOS @ ${stake.apyPct}% APY`,
        txHash: stake.depositTxHash,
        explorerUrl:
          sourceType === "solana_spl"
            ? `https://solscan.io/tx/${encodeURIComponent(stake.depositTxHash)}`
            : `https://solscan.io/token/AhXBUQmbhv9dNoZCiMYmXF4Gyi1cjQthWHFhTL2CJaSo`,
      })

      return NextResponse.json({ success: true, stake })
    }

    if (action === "claim") {
      const stakeId = String(body?.stakeId || "")
      const stake = getStakeById(stakeId)
      if (!stake || stake.username.toLowerCase() !== piSession.username.toLowerCase()) {
        return NextResponse.json({ error: "Staking position not found." }, { status: 404 })
      }

      const reward = computeAccruedTeosReward(stake)
      if (reward <= 0) {
        return NextResponse.json({
          success: true,
          claimedTeos: 0,
          message: "Accrued reward is 0 TEOS right now.",
        })
      }

      const sendRes = await sendTeosSplFromTreasury({
        toAddress: stake.solanaWallet,
        amountTeos: reward,
        maxRetries: 2,
      })

      if (!sendRes.ok || !sendRes.txHash) {
        return NextResponse.json(
          { error: sendRes.error || "Unable to send SPL reward from Treasury." },
          { status: 502 },
        )
      }

      const now = new Date().toISOString()
      stake.claimedTeos = Number((stake.claimedTeos + reward).toFixed(8))
      stake.lastClaimAt = now
      stake.claimTxs.unshift({
        amountTeos: reward,
        txHash: sendRes.txHash,
        explorerUrl: sendRes.explorerUrl!,
        createdAt: now,
      })

      await recordRealActivity({
        username: piSession.username,
        action: `claimed ${reward.toFixed(6)} $TEOS staking rewards`,
        amount: `+${reward.toFixed(6)} TEOS`,
        txHash: sendRes.txHash,
        explorerUrl: sendRes.explorerUrl,
      })

      return NextResponse.json({
        success: true,
        claimedTeos: reward,
        txHash: sendRes.txHash,
        explorerUrl: sendRes.explorerUrl,
      })
    }

    if (action === "unstake") {
      const stakeId = String(body?.stakeId || "")
      const confirmEarly = Boolean(body?.confirmEarly)
      const stake = getStakeById(stakeId)
      if (!stake || stake.username.toLowerCase() !== piSession.username.toLowerCase()) {
        return NextResponse.json({ error: "Staking position not found." }, { status: 404 })
      }
      if (stake.status !== "active") {
        return NextResponse.json({ error: "Position is already unstaked." }, { status: 400 })
      }

      const isEarly = Date.now() < new Date(stake.endDate).getTime()
      if (isEarly && !confirmEarly) {
        return NextResponse.json(
          {
            error: `Early unstake before ${new Date(stake.endDate).toLocaleDateString()} incurs a ${config.earlyUnstakePenaltyPct}% penalty. Confirm early unstake to proceed.`,
            requiresEarlyConfirm: true,
            penaltyPct: config.earlyUnstakePenaltyPct,
          },
          { status: 400 },
        )
      }

      const accrued = computeAccruedTeosReward(stake)
      const penalty = isEarly
        ? Number(((stake.amountTeos * config.earlyUnstakePenaltyPct) / 100).toFixed(6))
        : 0
      const payoutTeos = Number(Math.max(0, stake.amountTeos - penalty + accrued).toFixed(6))

      let unstakeTxHash = `ipo_unstake_${Date.now().toString(36)}`
      let explorerUrl = `https://solscan.io/token/AhXBUQmbhv9dNoZCiMYmXF4Gyi1cjQthWHFhTL2CJaSo`

      if (stake.sourceType === "solana_spl") {
        const sendRes = await sendTeosSplFromTreasury({
          toAddress: stake.solanaWallet,
          amountTeos: payoutTeos,
          maxRetries: 2,
        })
        if (!sendRes.ok || !sendRes.txHash) {
          return NextResponse.json(
            { error: sendRes.error || "On-chain SPL unstake payout failed." },
            { status: 502 },
          )
        }
        unstakeTxHash = sendRes.txHash
        explorerUrl = sendRes.explorerUrl!
      } else {
        creditUserIpoBalance(piSession.username, payoutTeos)
      }

      stake.status = isEarly ? "unstaked_early" : "unstaked"
      stake.unstakeTxHash = unstakeTxHash
      stake.lastClaimAt = new Date().toISOString()

      await recordRealActivity({
        username: piSession.username,
        action: isEarly ? `early-unstaked $TEOS (${penalty} TEOS penalty)` : "unstaked matured $TEOS",
        amount: `${payoutTeos.toLocaleString()} TEOS`,
        txHash: unstakeTxHash,
        explorerUrl,
      })

      return NextResponse.json({
        success: true,
        payoutTeos,
        penaltyTeos: penalty,
        txHash: unstakeTxHash,
        explorerUrl,
        stake,
      })
    }

    return NextResponse.json({ error: "Unsupported staking action." }, { status: 400 })
  } catch {
    return NextResponse.json({ error: "Invalid staking request." }, { status: 400 })
  }
}
