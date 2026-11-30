import { type NextRequest, NextResponse } from "next/server"

const STELLAR_ADDRESS_REGEX = /^G[A-Z2-7]{55}$/

interface ExplorerTx {
  hash: string
  createdAt: string
  successful: boolean
  feeCharged: string
  sourceAccount: string
  memo: string
  explorerUrl: string
  network: "pi_mainnet" | "stellar_public"
}

async function fetchHorizonJson(url: string, timeoutMs = 4500) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: "application/json", "User-Agent": "TEOS-BankChain/1.0" },
      cache: "no-store",
    })
    if (!res.ok) return { ok: false as const, status: res.status, data: null }
    return { ok: true as const, status: res.status, data: await res.json() }
  } catch {
    return { ok: false as const, status: 503, data: null }
  } finally {
    clearTimeout(timer)
  }
}

export async function GET(request: NextRequest) {
  const address = (request.nextUrl.searchParams.get("address") || "").trim()
  const chain = request.nextUrl.searchParams.get("chain") === "stellar" ? "stellar" : "pi"

  if (!address) {
    return NextResponse.json({
      connected: false,
      balancePi: null,
      transactions: [] as ExplorerTx[],
      message: "No data yet - Connect Pi Wallet",
      updatedAt: new Date().toISOString(),
    })
  }

  if (!STELLAR_ADDRESS_REGEX.test(address)) {
    return NextResponse.json({
      connected: true,
      validOnChainAddress: false,
      balancePi: 0,
      transactions: [] as ExplorerTx[],
      explorerAccountUrl: `https://blockexplorer.minepi.com/accounts/${encodeURIComponent(address)}`,
      message: "Connected Pi identity has not published a Mainnet public G... key yet.",
      updatedAt: new Date().toISOString(),
    })
  }

  const horizonBase =
    chain === "stellar" ? "https://horizon.stellar.org" : "https://api.mainnet.minepi.com"
  const explorerBase =
    chain === "stellar"
      ? "https://stellar.expert/explorer/public"
      : "https://blockexplorer.minepi.com"

  const [acctRes, txRes] = await Promise.all([
    fetchHorizonJson(`${horizonBase}/accounts/${encodeURIComponent(address)}`),
    fetchHorizonJson(`${horizonBase}/accounts/${encodeURIComponent(address)}/transactions?order=desc&limit=15`),
  ])

  let balancePi: number | null = null
  if (acctRes.ok && Array.isArray(acctRes.data?.balances)) {
    const native = acctRes.data.balances.find((b: { asset_type?: string }) => b.asset_type === "native")
    balancePi = native ? Number(native.balance) : 0
  } else if (acctRes.status === 404) {
    balancePi = 0
  }

  const records = Array.isArray(txRes.data?._embedded?.records) ? txRes.data._embedded.records : []
  const transactions: ExplorerTx[] = records.map((r: Record<string, unknown>) => ({
    hash: String(r.hash || ""),
    createdAt: String(r.created_at || new Date().toISOString()),
    successful: Boolean(r.successful),
    feeCharged: String(r.fee_charged || "0"),
    sourceAccount: String(r.source_account || ""),
    memo: typeof r.memo === "string" ? r.memo : "",
    explorerUrl: `${explorerBase}/tx/${encodeURIComponent(String(r.hash || ""))}`,
    network: chain === "stellar" ? "stellar_public" : "pi_mainnet",
  }))

  return NextResponse.json({
    connected: true,
    validOnChainAddress: true,
    address,
    balancePi,
    transactions,
    explorerAccountUrl: `${explorerBase}/accounts/${encodeURIComponent(address)}`,
    source: chain === "stellar" ? "Stellar Public Horizon" : "Pi Mainnet Horizon",
    updatedAt: new Date().toISOString(),
  })
}
