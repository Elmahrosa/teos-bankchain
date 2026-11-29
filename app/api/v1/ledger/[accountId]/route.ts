import { NextRequest, NextResponse } from "next/server"

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ accountId: string }> },
) {
  const { accountId } = await context.params
  const now = Date.now()

  return NextResponse.json({
    accountId,
    entries: [
      {
        id: "ldg_101",
        settlementId: "stl_001",
        accountId,
        creditAmount: 45000,
        balance: 125450.5,
        currency: "EGP",
        timestamp: new Date(now - 2 * 86400000).toISOString(),
        description: "Corporate Payroll Settlement (pacs.008.001.08)",
      },
      {
        id: "ldg_102",
        settlementId: "stl_002",
        accountId,
        debitAmount: 15000,
        balance: 80450.5,
        currency: "EGP",
        timestamp: new Date(now - 3 * 86400000).toISOString(),
        description: "Pi Bridge Liquidity Rebalance",
      },
    ],
  })
}
