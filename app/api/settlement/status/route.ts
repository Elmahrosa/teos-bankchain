import { type NextRequest, NextResponse } from "next/server"
import { getSettlementSession } from "@/lib/api-sandbox"

export async function GET(request: NextRequest) {
  const id = request.nextUrl.searchParams.get("id")
  if (!id) {
    return NextResponse.json({ error: "Query parameter 'id' is required." }, { status: 400 })
  }

  const session = getSettlementSession(id)
  if (!session) {
    return NextResponse.json({ error: "Settlement not found." }, { status: 404 })
  }

  return NextResponse.json({
    settlement: session,
    slaTargetMs: 3000,
    feeUsd: session.feeUsd,
  })
}
