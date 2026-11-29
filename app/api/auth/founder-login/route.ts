import { type NextRequest, NextResponse } from "next/server"
import { createHmac, timingSafeEqual } from "crypto"

function safeEqual(a: string, b: string) {
  const ba = Buffer.from(a)
  const bb = Buffer.from(b)
  return ba.length === bb.length && timingSafeEqual(ba, bb)
}

export async function POST(request: NextRequest) {
  const user = process.env.FOUNDER_USERNAME
  const pass = process.env.FOUNDER_PASSWORD
  const secret = process.env.SESSION_SECRET
  if (!user || !pass || !secret) {
    return NextResponse.json({ error: "Server not configured" }, { status: 500 })
  }
  try {
    const { username, password } = await request.json()
    if (
      typeof username !== "string" ||
      typeof password !== "string" ||
      !safeEqual(username, user) ||
      !safeEqual(password, pass)
    ) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 })
    }
    const payload = Buffer.from(
      JSON.stringify({ role: "founder", exp: Date.now() + 8 * 3600 * 1000 })
    ).toString("base64url")
    const sig = createHmac("sha256", secret).update(payload).digest("base64url")
    const res = NextResponse.json({ success: true, redirectUrl: "/founder-dashboard" })
    res.cookies.set("founder_session", payload + "." + sig, {
      httpOnly: true,
      secure: true,
      sameSite: "strict",
      path: "/",
      maxAge: 8 * 3600,
    })
    return res
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 })
  }
}