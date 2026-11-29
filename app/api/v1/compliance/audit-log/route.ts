import { type NextRequest, NextResponse } from "next/server"

const recentAuditEntries: any[] = []

export async function GET() {
  return NextResponse.json({ entries: recentAuditEntries.slice(-100).reverse() })
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const entry = {
      id: `audit_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      ...body,
      recordedAt: new Date().toISOString(),
    }
    recentAuditEntries.push(entry)
    if (recentAuditEntries.length > 500) {
      recentAuditEntries.shift()
    }
    return NextResponse.json({ success: true, entry })
  } catch {
    return NextResponse.json({ error: "Invalid audit payload" }, { status: 400 })
  }
}
