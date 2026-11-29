import { NextResponse } from "next/server"

export async function GET() {
  return NextResponse.json({
    status: "healthy",
    timestamp: new Date().toISOString(),
    service: "teos-bankchain-api",
    version: "1.1.0",
    services: {
      ledger: "operational",
      compliance: "operational",
      fxOracle: "operational",
      piBridge: "operational",
    },
  })
}
