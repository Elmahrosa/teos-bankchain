import assert from "node:assert/strict"
import { registerHooks } from "node:module"
import { describe, it } from "node:test"

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (context.parentURL?.endsWith("/middleware.ts")) {
      if (specifier === "./lib/founder-session") {
        return nextResolve(new URL("./lib/founder-session.ts", context.parentURL).href, context)
      }
      if (specifier === "./lib/pi-auth-session") {
        return nextResolve(new URL("./lib/pi-auth-session.ts", context.parentURL).href, context)
      }
    }
    return nextResolve(specifier, context)
  },
})

// Test-only placeholder, not a production secret and never printed.
process.env.SESSION_SECRET = "test-only-api-auth-secret-placeholder"

const { middleware, isAuthRequiredApiPath } = await import("../middleware.ts")
const { createPiSessionCookie, PI_SESSION_COOKIE } = await import("../lib/pi-auth-session.ts")
const { NextRequest } = await import("next/server.js")

const session = {
  uid: "test-uid",
  username: "test-pioneer",
  walletAddress: "test-wallet",
  role: "user",
  kycStatus: "pending",
  piAccessToken: "test-token",
}

function requestFor(pathname, piCookie) {
  const headers = piCookie ? { cookie: `${PI_SESSION_COOKIE}=${piCookie}` } : {}
  return new NextRequest(`http://localhost${pathname}`, { headers })
}

describe("sensitive API authentication", () => {
  it("classifies sensitive paths and leaves public paths unguarded", () => {
    assert.equal(isAuthRequiredApiPath("/api/v1/ledger"), true)
    assert.equal(isAuthRequiredApiPath("/api/v1/compliance/audit-log"), true)
    assert.equal(isAuthRequiredApiPath("/api/settlement/initiate"), true)
    assert.equal(isAuthRequiredApiPath("/api/pi/pay"), true)
    assert.equal(isAuthRequiredApiPath("/api/v1/health"), false)
    assert.equal(isAuthRequiredApiPath("/api/v1/fx/rates"), false)
  })

  it("rejects anonymous ledger access", async () => {
    const response = await middleware(requestFor("/api/v1/ledger/account-1"))
    assert.equal(response.status, 401)
  })

  it("rejects anonymous settlement and payment mutations", async () => {
    assert.equal((await middleware(requestFor("/api/settlement/initiate"))).status, 401)
    assert.equal((await middleware(requestFor("/api/pi/complete-payment"))).status, 401)
  })

  it("allows a verified Pi session through on sensitive paths", async () => {
    const cookie = await createPiSessionCookie(session)
    assert.equal((await middleware(requestFor("/api/v1/ledger/account-1", cookie))).status, 200)
    assert.equal((await middleware(requestFor("/api/ai/chat", cookie))).status, 200)
  })
})
