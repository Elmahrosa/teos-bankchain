import { type NextRequest, NextResponse } from "next/server"
import { FOUNDER_SESSION_COOKIE, verifyFounderSession } from "@/lib/founder-session"
import { recordRealActivity } from "@/lib/server-activity"
import { getServerPlatformState } from "@/lib/server-platform-state"
import {
  fetchPiTreasuryBalance,
  getConfiguredTreasuryWallets,
  sendTeosSplFromTreasury,
} from "@/lib/server-solana-spl"
import {
  addTeosAudit,
  getRealIpoSoldTeos,
  getTeosFounderConfig,
  listTeosAuditLog,
  listTeosIpoPurchases,
  updateIpoPurchaseStatus,
  updateTeosFounderConfig,
} from "@/lib/server-teos-store"
import { TEOS_MINT, TEOS_RPC, getTeosBalance, getTeosMetadata } from "@/lib/teos-contract"

export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
  const founderCookie = request.cookies.get(FOUNDER_SESSION_COOKIE)?.value
  const verified = founderCookie ? await verifyFounderSession(founderCookie) : false
  if (!verified) {
    return NextResponse.json({ error: "Founder authentication required." }, { status: 401 })
  }

  const wallets = getConfiguredTreasuryWallets()
  const [metadata, soldTeos, purchases, treasuryTeos, piTreasury] = await Promise.all([
    getTeosMetadata(TEOS_RPC),
    getRealIpoSoldTeos(),
    listTeosIpoPurchases(),
    wallets.teosTreasuryWallet ? getTeosBalance(wallets.teosTreasuryWallet, TEOS_RPC) : Promise.resolve(null),
    fetchPiTreasuryBalance(wallets.piTreasuryWallet),
  ])

  const platform = getServerPlatformState()
  return NextResponse.json({
    mint: TEOS_MINT,
    config: getTeosFounderConfig(),
    metadata,
    soldTeos,
    purchases,
    auditLog: listTeosAuditLog(),
    killSwitchHistory: platform.killSwitchHistory,
    treasury: {
      teosTreasuryWallet: wallets.teosTreasuryWallet || null,
      teosStakingVault: wallets.teosStakingVault || null,
      piTreasuryWallet: wallets.piTreasuryWallet || null,
      treasurySignerConfigured: wallets.treasurySignerConfigured,
      teosTreasuryBalance: treasuryTeos?.balance ?? null,
      piTreasuryBalance: piTreasury.balancePi,
    },
  })
}

export async function POST(request: NextRequest) {
  const founderCookie = request.cookies.get(FOUNDER_SESSION_COOKIE)?.value
  const verified = founderCookie ? await verifyFounderSession(founderCookie) : false
  if (!verified) {
    return NextResponse.json({ error: "Founder authentication required." }, { status: 401 })
  }

  try {
    const body = await request.json()
    const action = String(body?.action || "update_config")

    if (action === "update_config") {
      const teosPerPi = body?.teosPerPi !== undefined ? Number(body.teosPerPi) : undefined
      const stakingApyPct = body?.stakingApyPct !== undefined ? Number(body.stakingApyPct) : undefined
      const ipoPaused = typeof body?.ipoPaused === "boolean" ? body.ipoPaused : undefined

      const updated = updateTeosFounderConfig({ teosPerPi, stakingApyPct, ipoPaused }, "Founder God Mode")
      return NextResponse.json({ success: true, config: updated })
    }

    if (action === "retry_delivery") {
      const purchaseId = String(body?.purchaseId || "")
      const all = await listTeosIpoPurchases()
      const target = all.find((p) => p.id === purchaseId)
      if (!target) {
        return NextResponse.json({ error: "Purchase order not found." }, { status: 404 })
      }
      if (target.status === "completed") {
        return NextResponse.json({ error: "Order already completed on Solana." }, { status: 400 })
      }

      const sendRes = await sendTeosSplFromTreasury({
        toAddress: target.solanaWallet,
        amountTeos: target.teosAmount,
        maxRetries: 2,
      })
      if (!sendRes.ok || !sendRes.txHash) {
        const failed = updateIpoPurchaseStatus(target.id, {
          status: "failed_delivery",
          error: sendRes.error || "Retry SPL transfer failed.",
        })
        addTeosAudit("Founder God Mode", "RETRY_DELIVERY_FAILED", `${target.id}: ${sendRes.error}`)
        return NextResponse.json({ error: sendRes.error, purchase: failed }, { status: 502 })
      }

      const updated = updateIpoPurchaseStatus(target.id, {
        status: "completed",
        solanaTxHash: sendRes.txHash,
        explorerUrl: sendRes.explorerUrl || null,
        error: null,
        refundRequested: false,
      })
      addTeosAudit("Founder God Mode", "RETRY_DELIVERY_SUCCESS", `${target.id} -> ${sendRes.txHash}`)
      await recordRealActivity({
        username: target.piUsername,
        action: `received retried ${target.teosAmount.toLocaleString()} $TEOS IPO`,
        amount: `${target.teosAmount.toLocaleString()} TEOS`,
        txHash: sendRes.txHash,
        explorerUrl: sendRes.explorerUrl,
      })

      return NextResponse.json({ success: true, purchase: updated })
    }

    if (action === "mark_refunded") {
      const purchaseId = String(body?.purchaseId || "")
      const updated = updateIpoPurchaseStatus(purchaseId, {
        status: "refunded",
        refundRequested: false,
        error: "Pi refund settled by Founder",
      })
      if (!updated) {
        return NextResponse.json({ error: "Purchase order not found." }, { status: 404 })
      }
      addTeosAudit("Founder God Mode", "IPO_REFUND_MARKED", `${purchaseId} marked refunded`)
      return NextResponse.json({ success: true, purchase: updated })
    }

    return NextResponse.json({ error: "Unsupported Founder $TEOS action." }, { status: 400 })
  } catch {
    return NextResponse.json({ error: "Invalid Founder $TEOS request." }, { status: 400 })
  }
}
