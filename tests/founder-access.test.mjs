import assert from "node:assert/strict"
import { randomBytes } from "node:crypto"
import { registerHooks } from "node:module"
import { describe, it } from "node:test"

// Node's ESM resolver needs an explicit extension for the middleware's local
// import; Next.js resolves the extensionless path normally.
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

const { middleware } = await import("../middleware.ts")
const { createFounderSessionCookie, FOUNDER_SESSION_COOKIE } = await import("../lib/founder-session.ts")
const { NextRequest } = await import("next/server.js")

// Test-only secret; generated at runtime and never printed.
process.env.SESSION_SECRET = randomBytes(32).toString("hex")

function requestFor(pathname, cookie) {
  const headers = cookie ? { cookie: `${FOUNDER_SESSION_COOKIE}=${cookie}` } : {}
  return new NextRequest(`http://localhost${pathname}`, { headers })
}

describe("founder dashboard middleware", () => {
  it("rejects /founder-dashboard without a cookie", async () => {
    const response = await middleware(requestFor("/founder-dashboard"))
    assert.equal(response.status, 307)
    assert.equal(new URL(response.headers.get("location")).pathname, "/founder-login")
  })

  it("rejects a malformed cookie", async () => {
    const response = await middleware(requestFor("/founder-dashboard", "not-a-session"))
    assert.equal(response.status, 307)
    assert.equal(new URL(response.headers.get("location")).pathname, "/founder-login")
  })

  it("rejects a cookie with a tampered signature", async () => {
    const valid = await createFounderSessionCookie(process.env.SESSION_SECRET, Date.now() + 3_600_000)
    const separator = valid.lastIndexOf(".")
    const signature = valid.slice(separator + 1)
    const flipped = (signature[0] === "A" ? "B" : "A") + signature.slice(1)
    const tampered = `${valid.slice(0, separator + 1)}${flipped}`
    const response = await middleware(requestFor("/founder-dashboard", tampered))
    assert.equal(response.status, 307)
  })

  it("rejects an expired cookie", async () => {
    const expired = await createFounderSessionCookie(process.env.SESSION_SECRET, Date.now() - 1000)
    const response = await middleware(requestFor("/founder-dashboard", expired))
    assert.equal(response.status, 307)
  })

  it("allows a valid cookie", async () => {
    const valid = await createFounderSessionCookie(process.env.SESSION_SECRET, Date.now() + 3_600_000)
    const response = await middleware(requestFor("/founder-dashboard", valid))
    assert.equal(response.status, 200)
  })

  it("returns 401 for a founder-only API route without a cookie", async () => {
    const response = await middleware(requestFor("/api/v1/analytics/metrics"))
    assert.equal(response.status, 401)
  })
})
