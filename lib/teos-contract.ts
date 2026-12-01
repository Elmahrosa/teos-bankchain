import { Connection, PublicKey } from "@solana/web3.js"
import { getMint } from "@solana/spl-token"

export const TEOS_MINT = "AhXBUQmbhv9dNoZCiMYmXF4Gyi1cjQthWHFhTL2CJaSo"
export const TEOS_SOLSCAN_URL = `https://solscan.io/token/${TEOS_MINT}`
export const TEOS_RPC =
  process.env.NEXT_PUBLIC_SOLANA_RPC?.trim() || "https://api.mainnet-beta.solana.com"

const METAPLEX_METADATA_PROGRAM = new PublicKey("metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s")

export interface TeosOnChainMetadata {
  mint: string
  name: string
  symbol: string
  decimals: number | null
  totalSupplyRaw: string | null
  totalSupply: number | null
  mintAuthority: string | null
  freezeAuthority: string | null
  source: "On-chain Solana"
  fetchedAt: string
  available: boolean
  error?: string
}

export interface TeosBalanceResult {
  walletAddress: string
  balance: number | null
  rawAmount: string | null
  decimals: number | null
  tokenAccount: string | null
  source: "On-chain Solana"
  available: boolean
  error?: string
}

export interface TeosHoldersResult {
  count: number | null
  source: string
  explorerUrl: string
  message: string
}

export interface TeosPriceResult {
  usdPrice: number | null
  source: string
  updatedAt: string
  available: boolean
  error?: string
}

export function getSolanaConnection(rpcUrl?: string): Connection {
  return new Connection(rpcUrl || TEOS_RPC, "confirmed")
}

export function isValidSolanaAddress(address: string): boolean {
  const clean = address.trim()
  if (!clean || clean.length < 32 || clean.length > 44) return false
  try {
    const pk = new PublicKey(clean)
    return PublicKey.isOnCurve(pk.toBytes()) || pk.toBase58() === clean
  } catch {
    return false
  }
}

export function getSolscanTxUrl(txHash: string): string {
  return `https://solscan.io/tx/${encodeURIComponent(txHash)}`
}

export function getSolscanAccountUrl(address: string): string {
  return `https://solscan.io/account/${encodeURIComponent(address)}`
}

function parseMetaplexNameAndSymbol(data: Uint8Array): { name: string | null; symbol: string | null } {
  try {
    // Metaplex Metadata v1 layout:
    // 1 byte key + 32 bytes updateAuthority + 32 bytes mint = 65
    // 4-byte LE len + name string, then 4-byte LE len + symbol string
    if (data.length < 75) return { name: null, symbol: null }
    const view = new DataView(data.buffer, data.byteOffset, data.byteLength)
    const decoder = new TextDecoder()

    let offset = 65
    const nameLen = view.getUint32(offset, true)
    offset += 4
    if (nameLen > 100 || offset + nameLen > data.length) return { name: null, symbol: null }
    const rawName = decoder.decode(data.slice(offset, offset + nameLen)).replace(/\0/g, "").trim()
    offset += nameLen

    if (offset + 4 > data.length) return { name: rawName || null, symbol: null }
    const symLen = view.getUint32(offset, true)
    offset += 4
    if (symLen > 32 || offset + symLen > data.length) return { name: rawName || null, symbol: null }
    const rawSym = decoder.decode(data.slice(offset, offset + symLen)).replace(/\0/g, "").trim()

    return {
      name: rawName || null,
      symbol: rawSym || null,
    }
  } catch {
    return { name: null, symbol: null }
  }
}

export async function getTeosMetadata(rpcUrl?: string): Promise<TeosOnChainMetadata> {
  const fetchedAt = new Date().toISOString()
  try {
    const conn = getSolanaConnection(rpcUrl)
    const mintPk = new PublicKey(TEOS_MINT)
    const mintInfo = await getMint(conn, mintPk, "confirmed")
    const decimals = mintInfo.decimals
    const supplyNum = Number(mintInfo.supply) / Math.pow(10, decimals)

    let name = "TEOS"
    let symbol = "TEOS"
    try {
      const [metadataPda] = await PublicKey.findProgramAddress(
        [new TextEncoder().encode("metadata"), METAPLEX_METADATA_PROGRAM.toBytes(), mintPk.toBytes()],
        METAPLEX_METADATA_PROGRAM,
      )
      const acc = await conn.getAccountInfo(metadataPda, "confirmed")
      if (acc?.data) {
        const parsed = parseMetaplexNameAndSymbol(acc.data)
        if (parsed.name) name = parsed.name
        if (parsed.symbol) symbol = parsed.symbol
      }
    } catch (metaErr) {
      console.warn("[teos-contract] Metaplex metadata PDA read skipped:", metaErr)
    }

    return {
      mint: TEOS_MINT,
      name,
      symbol,
      decimals,
      totalSupplyRaw: mintInfo.supply.toString(),
      totalSupply: Number.isFinite(supplyNum) ? supplyNum : null,
      mintAuthority: mintInfo.mintAuthority ? mintInfo.mintAuthority.toBase58() : null,
      freezeAuthority: mintInfo.freezeAuthority ? mintInfo.freezeAuthority.toBase58() : null,
      source: "On-chain Solana",
      fetchedAt,
      available: true,
    }
  } catch (err) {
    console.error("[teos-contract] getTeosMetadata RPC failure:", err)
    return {
      mint: TEOS_MINT,
      name: "TEOS",
      symbol: "TEOS",
      decimals: null,
      totalSupplyRaw: null,
      totalSupply: null,
      mintAuthority: null,
      freezeAuthority: null,
      source: "On-chain Solana",
      fetchedAt,
      available: false,
      error: "Decimals Unavailable",
    }
  }
}

export async function getTeosBalance(walletAddress: string, rpcUrl?: string): Promise<TeosBalanceResult> {
  const clean = walletAddress.trim()
  if (!isValidSolanaAddress(clean)) {
    return {
      walletAddress: clean,
      balance: null,
      rawAmount: null,
      decimals: null,
      tokenAccount: null,
      source: "On-chain Solana",
      available: false,
      error: "Invalid Solana Address",
    }
  }

  try {
    const conn = getSolanaConnection(rpcUrl)
    const ownerPk = new PublicKey(clean)
    const mintPk = new PublicKey(TEOS_MINT)
    const accounts = await conn.getParsedTokenAccountsByOwner(ownerPk, { mint: mintPk }, "confirmed")

    if (!accounts.value.length) {
      return {
        walletAddress: clean,
        balance: 0,
        rawAmount: "0",
        decimals: null,
        tokenAccount: null,
        source: "On-chain Solana",
        available: true,
      }
    }

    let totalBalance = 0
    let totalRaw = BigInt(0)
    let decimals: number | null = null
    for (const item of accounts.value) {
      const info = item.account.data.parsed?.info
      const tokAmount = info?.tokenAmount
      if (tokAmount) {
        const uiAmt =
          typeof tokAmount.uiAmount === "number"
            ? tokAmount.uiAmount
            : Number(tokAmount.uiAmountString || 0)
        if (Number.isFinite(uiAmt)) totalBalance += uiAmt
        if (typeof tokAmount.amount === "string") {
          try {
            totalRaw += BigInt(tokAmount.amount)
          } catch {
            // skip malformed amount
          }
        }
        if (typeof tokAmount.decimals === "number") decimals = tokAmount.decimals
      }
    }

    return {
      walletAddress: clean,
      balance: Number(totalBalance.toFixed(9)),
      rawAmount: totalRaw.toString(),
      decimals,
      tokenAccount: accounts.value[0].pubkey.toBase58(),
      source: "On-chain Solana",
      available: true,
    }
  } catch (err) {
    console.error("[teos-contract] getTeosBalance RPC failure:", err)
    return {
      walletAddress: clean,
      balance: null,
      rawAmount: null,
      decimals: null,
      tokenAccount: null,
      source: "On-chain Solana",
      available: false,
      error: "Solana RPC Unavailable — Retry",
    }
  }
}

export async function getTeosHoldersCount(): Promise<TeosHoldersResult> {
  try {
    const base = typeof window !== "undefined" ? "" : process.env.NEXT_PUBLIC_API_URL || ""
    const res = await fetch(`${base}/api/teos/contract?action=holders`, { cache: "no-store" })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const data = await res.json()
    if (data?.holders) return data.holders as TeosHoldersResult
  } catch (err) {
    console.error("[teos-contract] getTeosHoldersCount error:", err)
  }
  return {
    count: null,
    source: "Solscan Explorer",
    explorerUrl: TEOS_SOLSCAN_URL,
    message: "Holders: Fetch via Explorer",
  }
}

export async function getTeosPrice(): Promise<TeosPriceResult> {
  try {
    const res = await fetch("/api/teos/price", { cache: "no-store" })
    const data = await res.json()
    if (!res.ok || data?.available === false || typeof data?.usdPrice !== "number") {
      return {
        usdPrice: null,
        source: data?.source || "Jupiter / CoinGecko / Birdeye",
        updatedAt: data?.updatedAt || new Date().toISOString(),
        available: false,
        error: data?.error || "Price Unavailable",
      }
    }
    return data as TeosPriceResult
  } catch (err) {
    console.error("[teos-contract] getTeosPrice failed:", err)
    return {
      usdPrice: null,
      source: "Jupiter / CoinGecko / Birdeye",
      updatedAt: new Date().toISOString(),
      available: false,
      error: "Price Unavailable",
    }
  }
}
