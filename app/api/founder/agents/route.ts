import { type NextRequest, NextResponse } from "next/server"
import { FOUNDER_SESSION_COOKIE, verifyFounderSession } from "@/lib/founder-session"
import { assignAgentRoleByPiUsername, listPiProfiles } from "@/lib/pi-profiles"
import { insertSupabaseRow } from "@/lib/supabase-bridge"

export async function GET(request: NextRequest) {
  const cookie = request.cookies.get(FOUNDER_SESSION_COOKIE)?.value
  if (!(await verifyFounderSession(cookie))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  const profiles = listPiProfiles()
  return NextResponse.json({
    agents: profiles.filter((p) => p.role === "agent"),
    profiles,
  })
}

export async function POST(request: NextRequest) {
  const cookie = request.cookies.get(FOUNDER_SESSION_COOKIE)?.value
  if (!(await verifyFounderSession(cookie))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const body = await request.json()
    if (body?.email) {
      return NextResponse.json(
        { error: "Email invites are disabled. Assign Agents strictly by Pi Username." },
        { status: 400 },
      )
    }

    const piUsername = typeof body?.piUsername === "string" ? body.piUsername : ""
    const assigned = await assignAgentRoleByPiUsername(piUsername)

    await insertSupabaseRow("audit_trail", {
      actor_id: "founder",
      actor_role: "founder",
      event_type: "agent_role_assigned",
      resource_id: assigned.pi_uid,
      action_summary: `Founder assigned Agent role to @${assigned.pi_username}`,
      prev_hash: "0".repeat(64),
      entry_hash: `${Date.now().toString(16)}_agent_${assigned.pi_uid}`.padEnd(64, "0").slice(0, 64),
    })

    return NextResponse.json({ success: true, agent: assigned })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Failed to assign agent" }, { status: 400 })
  }
}
