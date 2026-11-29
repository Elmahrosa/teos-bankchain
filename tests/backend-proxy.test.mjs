import assert from "node:assert/strict"
import { once } from "node:events"
import { createServer } from "node:http"
import { after, afterEach, describe, it } from "node:test"
import { registerHooks } from "node:module"

// The route uses the project's "@/" alias; Node needs an explicit file URL.
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/lib/")) {
      return nextResolve(new URL(`../lib/${specifier.slice(6)}.ts`, import.meta.url).href, context)
    }
    return nextResolve(specifier, context)
  },
})

const { GET, POST } = await import("../app/api/backend/[...path]/route.ts")
const { createPiSessionCookie, PI_SESSION_COOKIE } = await import("../lib/pi-auth-session.ts")
const { NextRequest } = await import("next/server.js")

// Test-only placeholders; no real key or token is used or printed.
const TEST_SECRET = "test-only-proxy-session-secret-placeholder"
const TEST_BACKEND_KEY = "test-only-proxy-backend-key-placeholder"
const ENV_NAMES = ["SESSION_SECRET", "BACKEND_API_URL", "BACKEND_API_KEY", "BACKEND_TIMEOUT_MS", "FOUNDER_PI_UID"]
const savedEnv = new Map(ENV_NAMES.map((name) => [name, process.env[name]]))

let lastRequest = null
let requestCount = 0
const server = createServer((req, res) => {
  lastRequest = { headers: req.headers, url: req.url }
  requestCount += 1
  const finish = () => {
    res.writeHead(200, { "Content-Type": "application/json" })
    res.end(JSON.stringify({ proxied: true, url: req.url }))
  }
  if (req.url.includes("slow")) setTimeout(finish, 300)
  else finish()
})
server.listen(0, "127.0.0.1")
await once(server, "listening")
const { port } = server.address()

function setTestEnv() {
  process.env.SESSION_SECRET = TEST_SECRET
  process.env.BACKEND_API_URL = `http://127.0.0.1:${port}`
  process.env.BACKEND_API_KEY = TEST_BACKEND_KEY
  delete process.env.BACKEND_TIMEOUT_MS
  delete process.env.FOUNDER_PI_UID
}

function requestFor(pathname, cookie, init = {}) {
  const headers = { ...(init.headers || {}) }
  if (cookie) headers.cookie = `${PI_SESSION_COOKIE}=${cookie}`
  return new NextRequest(`http://localhost${pathname}`, { ...init, headers })
}

function contextFor(path) {
  return { params: Promise.resolve({ path }) }
}

async function sessionCookie(role = "user") {
  return createPiSessionCookie({
    uid: "pioneer-1",
    username: "test-pioneer",
    walletAddress: "test-wallet",
    role,
    kycStatus: "pending",
    piAccessToken: "test-token",
  })
}

afterEach(() => {
  setTestEnv()
  lastRequest = null
})

after(async () => {
  for (const [name, value] of savedEnv) {
    if (value === undefined) delete process.env[name]
    else process.env[name] = value
  }
  server.closeAllConnections()
  server.close()
  await once(server, "close")
})

describe("backend proxy", () => {
  it("makes a real proxied call with the backend's accepted auth and trusted identity", async () => {
    setTestEnv()
    const cookie = await sessionCookie()
    const response = await GET(
      requestFor("/api/backend/api/v1/payments/fx/rates", cookie),
      contextFor(["api", "v1", "payments", "fx", "rates"]),
    )

    assert.equal(response.status, 200)
    assert.deepEqual(await response.json(), {
      proxied: true,
      url: "/api/v1/payments/fx/rates",
    })
    assert.equal(lastRequest.headers["x-api-key"], TEST_BACKEND_KEY)
    assert.equal(lastRequest.headers["x-authenticated-user-id"], "pioneer-1")
    assert.equal(lastRequest.headers["x-authenticated-role"], "user")
  })

  it("strips client-supplied identity and key headers", async () => {
    setTestEnv()
    const cookie = await sessionCookie()
    const response = await GET(
      requestFor("/api/backend/api/v1/payments/fx/rates", cookie, {
        headers: {
          "x-api-key": "client-supplied-value",
          "x-authenticated-user-id": "attacker",
          "x-authenticated-role": "bank_admin",
        },
      }),
      contextFor(["api", "v1", "payments", "fx", "rates"]),
    )

    assert.equal(response.status, 200)
    assert.equal(lastRequest.headers["x-api-key"], TEST_BACKEND_KEY)
    assert.equal(lastRequest.headers["x-authenticated-user-id"], "pioneer-1")
    assert.equal(lastRequest.headers["x-authenticated-role"], "user")
  })

  it("rejects disallowed paths and methods before contacting the backend", async () => {
    setTestEnv()
    const cookie = await sessionCookie()
    const countBefore = requestCount

    const unknownPath = await GET(
      requestFor("/api/backend/api/v1/internal/secrets", cookie),
      contextFor(["api", "v1", "internal", "secrets"]),
    )
    const wrongMethod = await POST(
      requestFor("/api/backend/api/v1/payments/fx/rates", cookie),
      contextFor(["api", "v1", "payments", "fx", "rates"]),
    )

    assert.equal(unknownPath.status, 404)
    assert.equal(wrongMethod.status, 405)
    assert.equal(requestCount, countBefore)
  })

  it("rejects anonymous calls and oversized bodies", async () => {
    setTestEnv()
    const cookie = await sessionCookie()
    const anonymous = await GET(
      requestFor("/api/backend/api/v1/payments/fx/rates"),
      contextFor(["api", "v1", "payments", "fx", "rates"]),
    )
    assert.equal(anonymous.status, 401)

    const countBefore = requestCount
    const largeBody = await POST(
      requestFor("/api/backend/api/v1/payments/pi/create", cookie, {
        method: "POST",
        body: "x".repeat(65 * 1024),
        headers: { "content-type": "application/json" },
      }),
      contextFor(["api", "v1", "payments", "pi", "create"]),
    )
    assert.equal(largeBody.status, 413)
    assert.equal(requestCount, countBefore)
  })

  it("returns 504 when the upstream request exceeds the configured timeout", async () => {
    setTestEnv()
    process.env.BACKEND_TIMEOUT_MS = "30"
    const cookie = await sessionCookie()
    const response = await GET(
      requestFor("/api/backend/api/v1/payments/fx/rates?slow=1", cookie),
      contextFor(["api", "v1", "payments", "fx", "rates"]),
    )
    assert.equal(response.status, 504)
  })
})
