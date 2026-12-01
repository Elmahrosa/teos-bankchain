import { type NextRequest, NextResponse } from "next/server"
import { getRealPlatformTelemetry, recordVisitorPing } from "@/lib/server-platform-state"

export async function GET() {
  return NextResponse.json(getRealPlatformTelemetry())
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}))
    const visitorId = typeof body?.visitorId === "string" ? body.visitorId.slice(0, 64) : ""
    const activeVisitors = recordVisitorPing(visitorId)
    return NextResponse.json({
      ...getRealPlatformTelemetry(),
      activeVisitors,
    })
  } catch {
    return NextResponse.json(getRealPlatformTelemetry())
  }
}
