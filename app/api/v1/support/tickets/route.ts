import { NextRequest, NextResponse } from "next/server"

interface StoredTicket {
  id: string
  name: string
  email: string
  priority: string
  category: string
  subject: string
  description: string
  language: string
  createdAt: string
}

const sessionTickets: StoredTicket[] = []

export async function GET() {
  return NextResponse.json({
    tickets: sessionTickets,
    count: sessionTickets.length,
  })
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const ticket: StoredTicket = {
      id: `TKT-${Date.now().toString().slice(-8)}`,
      name: String(body.name || "").slice(0, 120),
      email: String(body.email || "").slice(0, 160),
      priority: String(body.priority || "medium"),
      category: String(body.category || "general"),
      subject: String(body.subject || "").slice(0, 200),
      description: String(body.description || "").slice(0, 4000),
      language: String(body.language || "en"),
      createdAt: new Date().toISOString(),
    }
    sessionTickets.unshift(ticket)
    if (sessionTickets.length > 50) sessionTickets.pop()

    return NextResponse.json({ ticket, status: "created" }, { status: 201 })
  } catch {
    return NextResponse.json({ error: "Invalid support ticket payload" }, { status: 400 })
  }
}
