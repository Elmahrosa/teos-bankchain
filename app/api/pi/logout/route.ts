import { NextResponse } from "next/server"
import { PI_SESSION_COOKIE } from "@/lib/pi-auth-session"
import { FOUNDER_SESSION_COOKIE } from "@/lib/founder-session"

export async function POST() {
  const res = NextResponse.json({ success: true })
  res.cookies.set(PI_SESSION_COOKIE, "", {
    httpOnly: true,
    secure: true,
    sameSite: "strict",
    path: "/",
    maxAge: 0,
  })
  res.cookies.set(FOUNDER_SESSION_COOKIE, "", {
    httpOnly: true,
    secure: true,
    sameSite: "strict",
    path: "/",
    maxAge: 0,
  })
  return res
}
