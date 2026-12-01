import bs58 from "bs58"
import { Connection, Keypair, PublicKey } from "@solana/web3.js"
import { getMint, getOrCreateAssociatedTokenAccount, transfer } from "@solana/spl-token"
import {
  TEOS_MINT,
  TEOS_RPC,
  getSolscanTxUrl,
  isValidSolanaAddress,
} from "@/lib/teos-contract"

// SERVER-ONLY FILE: NEVER import this module in any "use client" component.

async function loadTreasuryKeypair(): Promise<Keypair | null> {
  const raw = process.env.TEOS_TREASURY_PRIVATE_KEY?.trim()
  if (!raw) return null
  try {
    if (raw.startsWith("[")) {
      const arr = JSON.parse(raw) as number[]
      return await Keypair.fromSecretKey(Uint8Array.from(arr))
    }
    const decoded = bs58.decode(raw)
    return await Keypair.fromSecretKey(decoded)
  } catch {
    console.error("[server-solana-spl] Invalid TEOS_TREASURY_PRIVATE_KEY format.")
    return null
  }
}

export function getConfiguredTreasuryWallets() {
  const teosTreasuryWallet = process.env.TEOS_TREASURY_WALLET?.trim() || ""
  const teosStakingVault = process.env.TEOS_STAKING_VAULT?.trim() || teosTreasuryWallet
  const piTreasuryWallet = process.env.PI_TREASURY_WALLET?.trim() || ""
  return {
    teosTreasuryWallet,
    teosStakingVault,
    piTreasuryWallet,
    treasurySignerConfigured: Boolean(process.env.TEOS_TREASURY_PRIVATE_KEY?.trim()),
  }
}

export async function sendTeosSplFromTreasury(params: {
  toAddress: string
  amountTeos: number
  maxRetries?: number
}): Promise<{
  ok: boolean
  txHash?: string
  explorerUrl?: string
  decimals?: number
  error?: string
}> {
  const cleanTo = params.toAddress.trim()
  if (!isValidSolanaAddress(cleanTo)) {
    return { ok: false, error: "Invalid Solana Address" }
  }
  if (!Number.isFinite(params.amountTeos) || params.amountTeos <= 0) {
    return { ok: false, error: "TEOS transfer amount must be greater than zero." }
  }

  const treasuryKp = await loadTreasuryKeypair()
  if (!treasuryKp) {
    return {
      ok: false,
      error: "TEOS_TREASURY_PRIVATE_KEY is not configured on the server; SPL transfer cannot be signed.",
    }
  }

  const conn = new Connection(TEOS_RPC, "confirmed")
  const mintPk = new PublicKey(TEOS_MINT)
  const recipientPk = new PublicKey(cleanTo)
  const retries = Math.max(1, Math.min(3, params.maxRetries ?? 3))

  let lastErr = "Solana SPL transfer failed."
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const mintInfo = await getMint(conn, mintPk, "confirmed")
      const decimals = mintInfo.decimals
      const rawAmount = BigInt(Math.round(params.amountTeos * Math.pow(10, decimals)))
      if (rawAmount <= BigInt(0)) {
        return { ok: false, error: "Computed raw SPL token amount is zero." }
      }

      const fromAta = await getOrCreateAssociatedTokenAccount(
        conn,
        treasuryKp,
        mintPk,
        treasuryKp.publicKey,
      )
      const toAta = await getOrCreateAssociatedTokenAccount(
        conn,
        treasuryKp,
        mintPk,
        recipientPk,
      )

      const signature = await transfer(
        conn,
        treasuryKp,
        fromAta.address,
        toAta.address,
        treasuryKp.publicKey,
        rawAmount,
      )

      return {
        ok: true,
        txHash: signature,
        explorerUrl: getSolscanTxUrl(signature),
        decimals,
      }
    } catch (err) {
      lastErr = err instanceof Error ? err.message : "Solana RPC transfer error"
      console.error(`[server-solana-spl] Transfer attempt ${attempt}/${retries} failed:`, lastErr)
    }
  }

  return { ok: false, error: lastErr }
}

export async function verifySolanaTxSignature(txHash: string): Promise<{
  verified: boolean
  error?: string
}> {
  const clean = txHash.trim()
  if (!/^[1-9A-HJ-NP-Za-km-z]{64,90}$/.test(clean)) {
    return { verified: false, error: "Invalid Solana transaction signature format." }
  }
  try {
    const conn = new Connection(TEOS_RPC, "confirmed")
    const status = await conn.getSignatureStatus(clean, { searchTransactionHistory: true })
    if (!status?.value || status.value.err) {
      return { verified: false, error: "Transaction not confirmed on Solana Mainnet." }
    }
    return { verified: true }
  } catch (err) {
    console.error("[server-solana-spl] verifySolanaTxSignature failed:", err)
    return { verified: false, error: "Solana RPC unavailable while verifying transaction." }
  }
}

export async function fetchPiTreasuryBalance(address: string): Promise<{
  balancePi: number | null
  available: boolean
  error?: string
}> {
  const clean = address.trim()
  if (!/^G[A-Z2-7]{55}$/.test(clean)) {
    return {
      balancePi: null,
      available: false,
      error: clean ? "Invalid Pi Treasury address" : "PI_TREASURY_WALLET not set",
    }
  }
  try {
    const res = await fetch(`https://api.mainnet.minepi.com/accounts/${encodeURIComponent(clean)}`, {
      cache: "no-store",
    })
    if (!res.ok) {
      return { balancePi: null, available: false, error: `Pi Horizon HTTP ${res.status}` }
    }
    const data = (await res.json()) as {
      balances?: Array<{ asset_type?: string; balance?: string }>
    }
    const native = data.balances?.find((b) => b.asset_type === "native")
    const parsed = native?.balance ? Number.parseFloat(native.balance) : 0
    return {
      balancePi: Number.isFinite(parsed) ? parsed : 0,
      available: true,
    }
  } catch (err) {
    console.error("[server-solana-spl] fetchPiTreasuryBalance failed:", err)
    return { balancePi: null, available: false, error: "Pi Horizon unreachable" }
  }
}

export async function fetchHeliusTeosHoldersCount(): Promise<{
  count: number | null
  source: string
  message: string
}> {
  const heliusKey = process.env.HELIUS_API_KEY?.trim()
  if (!heliusKey) {
    return {
      count: null,
      source: "Solscan Explorer",
      message: "Holders: Fetch via Explorer",
    }
  }
  try {
    let page = 1
    let total = 0
    const seen = new Set<string>()
    // Paginate up to 5 pages (5,000 token accounts) to prevent timeouts while giving a real count
    while (page <= 5) {
      const res = await fetch(`https://mainnet.helius-rpc.com/?api-key=${encodeURIComponent(heliusKey)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: `teos-holders-${page}`,
          method: "getTokenAccounts",
          params: {
            mint: TEOS_MINT,
            page,
            limit: 1000,
          },
        }),
        cache: "no-store",
      })
      if (!res.ok) break
      const json = (await res.json()) as {
        result?: { token_accounts?: Array<{ owner?: string; amount?: number }> }
      }
      const list = json?.result?.token_accounts || []
      for (const acc of list) {
        if (acc.owner && (acc.amount ?? 0) > 0) seen.add(acc.owner)
      }
      total = seen.size
      if (list.length < 1000) break
      page += 1
    }
    return {
      count: total,
      source: "Helius Solana RPC",
      message: `${total.toLocaleString()} active holders`,
    }
  } catch (err) {
    console.error("[server-solana-spl] Helius holder lookup failed:", err)
    return {
      count: null,
      source: "Solscan Explorer",
      message: "Holders: Fetch via Explorer",
    }
  }
}
