import { type NextRequest, NextResponse } from "next/server"
import { PI_SESSION_COOKIE, verifyPiSessionCookie } from "@/lib/pi-auth-session"
import { insertSupabaseRow } from "@/lib/supabase-bridge"

export async function POST(request: NextRequest) {
  const piCookie = request.cookies.get(PI_SESSION_COOKIE)?.value
  const piSession = await verifyPiSessionCookie(piCookie)
  let path = "/founder-dashboard"
  try {
    const body = await request.json()
    if (typeof body?.path === "string") path = body.path.slice(0, 120)
  } catch {
    // ignore
  }

  await insertSupabaseRow("audit_trail", {
    actor_id: piSession?.uid || "anonymous_pioneer",
    actor_role: piSession?.role || "user",
    event_type: "unauthorized_founder_access",
    resource_id: path,
    action_summary: `Non-founder @${piSession?.username || "guest"} redirected from ${path} to /client-dashboard`,
    prev_hash: "0".repeat(64),
    entry_hash: `${Date.now().toString(16)}_redir`.padEnd(64, "0").slice(0, 64),
  })

  return NextResponse.json({ logged: true })
}
