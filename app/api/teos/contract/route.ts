import { type NextRequest, NextResponse } from "next/server"
import { PI_SESSION_COOKIE, verifyPiSessionCookie } from "@/lib/pi-auth-session"
import {
  TEOS_MINT,
  TEOS_RPC,
  TEOS_SOLSCAN_URL,
  getTeosBalance,
  getTeosMetadata,
} from "@/lib/teos-contract"
import {
  fetchHeliusTeosHoldersCount,
  fetchPiTreasuryBalance,
  getConfiguredTreasuryWallets,
} from "@/lib/server-solana-spl"
import {
  getTotalActiveStakedTeos,
  getUserIpoBalance,
} from "@/lib/server-teos-store"

export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
  const walletParam = request.nextUrl.searchParams.get("wallet")?.trim() || ""
  const action = request.nextUrl.searchParams.get("action")

  const piCookie = request.cookies.get(PI_SESSION_COOKIE)?.value
  const piSession = piCookie ? await verifyPiSessionCookie(piCookie) : null

  if (action === "holders") {
    const holders = await fetchHeliusTeosHoldersCount()
    return NextResponse.json({
      mint: TEOS_MINT,
      holders: {
        ...holders,
        explorerUrl: TEOS_SOLSCAN_URL,
      },
    })
  }

  const wallets = getConfiguredTreasuryWallets()
  const [metadata, holders, treasuryTeos, piTreasury, userSolanaTeos] = await Promise.all([
    getTeosMetadata(TEOS_RPC),
    fetchHeliusTeosHoldersCount(),
    wallets.teosTreasuryWallet
      ? getTeosBalance(wallets.teosTreasuryWallet, TEOS_RPC)
      : Promise.resolve({
          walletAddress: "",
          balance: null,
          rawAmount: null,
          decimals: null,
          tokenAccount: null,
          source: "On-chain Solana" as const,
          available: false,
          error: "TEOS_TREASURY_WALLET not configured",
        }),
    fetchPiTreasuryBalance(wallets.piTreasuryWallet),
    walletParam ? getTeosBalance(walletParam, TEOS_RPC) : Promise.resolve(null),
  ])

  const ipoBalance = piSession ? getUserIpoBalance(piSession.username) : 0
  const stakedTeos = piSession ? getTotalActiveStakedTeos(piSession.username) : 0

  return NextResponse.json({
    mint: TEOS_MINT,
    solscanUrl: TEOS_SOLSCAN_URL,
    network: "Solana Mainnet",
    metadata,
    holders: {
      ...holders,
      explorerUrl: TEOS_SOLSCAN_URL,
    },
    treasury: {
      teosTreasuryWallet: wallets.teosTreasuryWallet || null,
      teosStakingVault: wallets.teosStakingVault || null,
      piTreasuryWallet: wallets.piTreasuryWallet || null,
      treasurySignerConfigured: wallets.treasurySignerConfigured,
      teosTreasuryBalance: treasuryTeos.balance,
      teosTreasuryAvailable: treasuryTeos.available,
      teosTreasuryError: treasuryTeos.error || null,
      piTreasuryBalance: piTreasury.balancePi,
      piTreasuryAvailable: piTreasury.available,
      piTreasuryError: piTreasury.error || null,
    },
    userWalletBalance: userSolanaTeos,
    userDbBalances: {
      authenticated: Boolean(piSession),
      username: piSession?.username || null,
      ipoBalance,
      stakedTeos,
    },
    fetchedAt: new Date().toISOString(),
  })
}
