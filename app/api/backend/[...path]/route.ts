// Authenticated server proxy for a small, explicit set of backend routes.
// The backend key and the verified user identity never come from the browser.
import { type NextRequest, NextResponse } from "next/server.js"
import { FOUNDER_SESSION_COOKIE, verifyFounderSession } from "@/lib/founder-session"
import { PI_SESSION_COOKIE, verifyPiSessionCookie } from "@/lib/pi-auth-session"

const BACKEND_URL_ENV = "BACKEND_API_URL"
const BACKEND_KEY_ENV = "BACKEND_API_KEY"
const FOUNDER_UID_ENV = "FOUNDER_PI_UID"
const TIMEOUT_ENV = "BACKEND_TIMEOUT_MS"

const MAX_BODY_BYTES = 64 * 1024
const DEFAULT_TIMEOUT_MS = 8000
const MAX_TIMEOUT_MS = 30_000

const PROXY_ROLES = new Set([
  "user",
  "agent",
  "founder",
  "bank_admin",
  "compliance_officer",
  "operations",
])

type ProxyRule = { pattern: RegExp; methods: readonly ("GET" | "POST")[] }

// Only these backend paths and methods are reachable through this proxy.
export const PROXY_ALLOWLIST: readonly ProxyRule[] = [
  { pattern: /^api\/v1\/ledger\/accounts$/, methods: ["GET", "POST"] },
  { pattern: /^api\/v1\/ledger\/accounts\/[^/]+$/, methods: ["GET"] },
  { pattern: /^api\/v1\/ledger\/transactions$/, methods: ["POST"] },
  { pattern: /^api\/v1\/compliance\/audit-log$/, methods: ["POST"] },
  { pattern: /^api\/v1\/compliance\/audit-logs$/, methods: ["GET"] },
  { pattern: /^api\/v1\/compliance\/audit-logs\/export$/, methods: ["POST"] },
  { pattern: /^api\/v1\/compliance\/audit-logs\/verify-chain$/, methods: ["GET"] },
  { pattern: /^api\/v1\/compliance\/alerts$/, methods: ["GET"] },
  { pattern: /^api\/v1\/compliance\/alerts\/[^/]+\/resolve$/, methods: ["POST"] },
  { pattern: /^api\/v1\/compliance\/sanctions\/screen$/, methods: ["POST"] },
  { pattern: /^api\/v1\/payments\/pi\/create$/, methods: ["POST"] },
  { pattern: /^api\/v1\/payments\/pi\/[^/]+$/, methods: ["GET"] },
  { pattern: /^api\/v1\/payments\/fx\/rates$/, methods: ["GET"] },
  { pattern: /^api\/v1\/payments\/fx\/convert$/, methods: ["POST"] },
  { pattern: /^health$/, methods: ["GET"] },
]

const BLOCKED_QUERY_KEYS = new Set([
  "token",
  "api_key",
  "apikey",
  "authorization",
  "x-api-key",
  "x-authenticated-user-id",
  "x-authenticated-role",
])

type RouteContext = { params: Promise<{ path: string[] }> }
type ProxyMethod = "GET" | "POST"
type ProxyIdentity = { userId: string; role: string }

function timeoutMs(): number {
  const parsed = Number(process.env[TIMEOUT_ENV]?.trim())
  if (!Number.isFinite(parsed) || parsed <= 0) return DEFAULT_TIMEOUT_MS
  return Math.min(Math.floor(parsed), MAX_TIMEOUT_MS)
}

async function resolveIdentity(request: NextRequest): Promise<ProxyIdentity | null> {
  if (await verifyFounderSession(request.cookies.get(FOUNDER_SESSION_COOKIE)?.value)) {
    const founderUid = process.env[FOUNDER_UID_ENV]?.trim()
    return founderUid ? { userId: founderUid, role: "founder" } : null
  }

  const piSession = await verifyPiSessionCookie(request.cookies.get(PI_SESSION_COOKIE)?.value)
  if (!piSession?.uid) return null
  return {
    userId: piSession.uid,
    role: PROXY_ROLES.has(piSession.role) ? piSession.role : "user",
  }
}

async function proxy(
  request: NextRequest,
  method: ProxyMethod,
  context: RouteContext,
): Promise<NextResponse> {
  const identity = await resolveIdentity(request)
  if (!identity) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { path } = await context.params
  const joinedPath = path?.join("/") ?? ""
  if (
    !path?.length ||
    path.some(
      (segment) =>
        !segment ||
        segment === "." ||
        segment === ".." ||
        segment.includes("/") ||
        segment.includes("\\") ||
        segment.includes("@"),
    )
  ) {
    return NextResponse.json({ error: "Invalid backend path" }, { status: 400 })
  }

  const pathAllowed = PROXY_ALLOWLIST.some((rule) => rule.pattern.test(joinedPath))
  if (!pathAllowed) {
    return NextResponse.json({ error: "Backend path not allowed" }, { status: 404 })
  }
  const ruleAllowed = PROXY_ALLOWLIST.some(
    (rule) => rule.pattern.test(joinedPath) && rule.methods.includes(method),
  )
  if (!ruleAllowed) {
    return NextResponse.json({ error: "Method not allowed" }, { status: 405 })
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
    const base = new URL(backendUrl)
    if (!/^https?:$/.test(base.protocol) || base.username || base.password) {
      return NextResponse.json({ error: "Invalid backend configuration" }, { status: 503 })
    }
    target = new URL(base.toString())
    target.pathname = `${base.pathname.replace(/\/+$/, "")}/${path.map(encodeURIComponent).join("/")}`
  } catch {
    return NextResponse.json({ error: "Invalid backend configuration" }, { status: 503 })
  }
  request.nextUrl.searchParams.forEach((value, key) => {
    if (!BLOCKED_QUERY_KEYS.has(key.toLowerCase())) target.searchParams.append(key, value)
  })

  // Built from scratch: client-supplied auth/identity headers are discarded.
  const headers: Record<string, string> = {
    Accept: "application/json",
    "X-API-Key": backendKey,
    "X-Authenticated-User-Id": identity.userId,
    "X-Authenticated-Role": identity.role,
  }
  const init: RequestInit = { method, headers, cache: "no-store" }

  if (method !== "GET") {
    const declaredLength = Number(request.headers.get("content-length") || "0")
    if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) {
      return NextResponse.json({ error: "Request body too large" }, { status: 413 })
    }
    const body = await request.text()
    if (new TextEncoder().encode(body).byteLength > MAX_BODY_BYTES) {
      return NextResponse.json({ error: "Request body too large" }, { status: 413 })
    }
    init.body = body
    headers["Content-Type"] = request.headers.get("content-type") || "application/json"
  }

  const controller = new AbortController()
  init.signal = controller.signal
  const timer = setTimeout(() => controller.abort(), timeoutMs())
  try {
    const upstream = await fetch(target, init)
    const body = await upstream.text()
    return new NextResponse(body, {
      status: upstream.status,
      headers: {
        "Content-Type": upstream.headers.get("content-type") || "application/json",
      },
    })
  } catch {
    if (controller.signal.aborted) {
      return NextResponse.json({ error: "Backend request timed out" }, { status: 504 })
    }
    return NextResponse.json({ error: "Backend request failed" }, { status: 502 })
  } finally {
    clearTimeout(timer)
  }
}

export function GET(request: NextRequest, context: RouteContext) {
  return proxy(request, "GET", context)
}

export function POST(request: NextRequest, context: RouteContext) {
  return proxy(request, "POST", context)
}
