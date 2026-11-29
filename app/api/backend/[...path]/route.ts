// Server-side proxy for backend calls. The backend API key never reaches the
// browser: it is read from server-only environment variables here.
import { type NextRequest, NextResponse } from "next/server"
import { FOUNDER_SESSION_COOKIE, verifyFounderSession } from "@/lib/founder-session"
import { PI_SESSION_COOKIE, verifyPiSessionCookie } from "@/lib/pi-auth-session"

const BACKEND_URL_ENV = "BACKEND_API_URL"
const BACKEND_KEY_ENV = "BACKEND_API_KEY"

type RouteContext = { params: Promise<{ path: string[] }> }

async function proxy(
  request: NextRequest,
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
  context: RouteContext,
): Promise<NextResponse> {
  const founderCookie = request.cookies.get(FOUNDER_SESSION_COOKIE)?.value
  const piCookie = request.cookies.get(PI_SESSION_COOKIE)?.value
  const [founderValid, piSession] = await Promise.all([
    verifyFounderSession(founderCookie),
    verifyPiSessionCookie(piCookie),
  ])
  if (!founderValid && !piSession) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { path } = await context.params
  if (
    !path.length ||
    path.some(
      (segment) =>
        segment === "." ||
        segment === ".." ||
        segment.includes("/") ||
        segment.includes("\\") ||
        segment.includes("@"),
    )
  ) {
    return NextResponse.json({ error: "Invalid backend path" }, { status: 400 })
  }

  const backendUrl = process.env[BACKEND_URL_ENV]?.trim()
  const backendKey = process.env[BACKEND_KEY_ENV]?.trim()
  if (!backendUrl || !backendKey) {
    return NextResponse.json(
      { error: `${BACKEND_URL_ENV} and ${BACKEND_KEY_ENV} must be configured on the server` },
      { status: 503 },
    )
  }

  let target: URL
  try {
    target = new URL(`${backendUrl.replace(/\/+$/, "")}/${path.map(encodeURIComponent).join("/")}`)
  } catch {
    return NextResponse.json({ error: "Invalid backend configuration" }, { status: 503 })
  }
  if (!/^https?:$/.test(target.protocol) || target.username || target.password) {
    return NextResponse.json({ error: "Invalid backend configuration" }, { status: 503 })
  }
  request.nextUrl.searchParams.forEach((value, key) => target.searchParams.append(key, value))

  const headers: Record<string, string> = {
    Accept: "application/json",
    "X-API-Key": backendKey,
  }
  const init: RequestInit = { method, headers }
  if (method !== "GET") {
    init.body = await request.text()
    headers["Content-Type"] = request.headers.get("content-type") || "application/json"
  }

  const upstream = await fetch(target, init)
  const body = await upstream.text()
  return new NextResponse(body, {
    status: upstream.status,
    headers: {
      "Content-Type": upstream.headers.get("content-type") || "application/json",
    },
  })
}

export function GET(request: NextRequest, context: RouteContext) {
  return proxy(request, "GET", context)
}

export function POST(request: NextRequest, context: RouteContext) {
  return proxy(request, "POST", context)
}

export function PUT(request: NextRequest, context: RouteContext) {
  return proxy(request, "PUT", context)
}

export function PATCH(request: NextRequest, context: RouteContext) {
  return proxy(request, "PATCH", context)
}

export function DELETE(request: NextRequest, context: RouteContext) {
  return proxy(request, "DELETE", context)
}
