import assert from "node:assert/strict"
import { registerHooks } from "node:module"
import { afterEach, beforeEach, describe, it } from "node:test"

// The route uses the project's "@/" alias; Node needs an explicit file URL.
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/lib/")) {
      return nextResolve(new URL(`../lib/${specifier.slice(6)}.ts`, import.meta.url).href, context)
    }
    return nextResolve(specifier, context)
  },
})

// Test-only placeholder, not a production secret and never printed.
process.env.SESSION_SECRET = "test-only-withdraw-session-secret-placeholder"

const { POST } = await import("../app/api/wallet/withdraw/route.ts")
const { onChainBroadcast } = await import("../lib/withdrawal-broadcast.ts")
const { createPiSessionCookie, PI_SESSION_COOKIE } = await import("../lib/pi-auth-session.ts")
const { NextRequest } = await import("next/server.js")

const savedEnv = new Map(
  ["NODE_ENV", "DEMO_MODE_ENABLED"].map((name) => [name, process.env[name]]),
)
const originalSend = onChainBroadcast.send
let broadcastCalls = 0

async function sessionCookie() {
  return createPiSessionCookie({
    uid: "pioneer-1",
    username: "test-pioneer",
    walletAddress: "test-wallet",
    role: "user",
    kycStatus: "pending",
  })
}

async function requestFor(body, withSession = true) {
  const headers = { "content-type": "application/json" }
  if (withSession) headers.cookie = `${PI_SESSION_COOKIE}=${await sessionCookie()}`
  return new NextRequest("http://localhost/api/wallet/withdraw", {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  })
}

beforeEach(() => {
  broadcastCalls = 0
  onChainBroadcast.send = async () => {
    broadcastCalls += 1
    return { txHash: "test-tx-hash" }
  }
})

afterEach(() => {
  onChainBroadcast.send = originalSend
  for (const [name, value] of savedEnv) {
    if (value === undefined) delete process.env[name]
    else process.env[name] = value
  }
})

describe("wallet withdrawal demo boundary", () => {
  it("ignores body.demoMode when DEMO_MODE_ENABLED is not true", async () => {
    process.env.NODE_ENV = "test"
    delete process.env.DEMO_MODE_ENABLED

    const response = await POST(
      await requestFor({ amount: 10, destination: "G-test-destination", demoMode: true }),
    )

    assert.equal(response.status, 200)
    assert.equal((await response.json()).mode, "live")
    assert.equal(broadcastCalls, 1)
  })

  it("ignores body.demoMode in production even when the flag is true", async () => {
    process.env.NODE_ENV = "production"
    process.env.DEMO_MODE_ENABLED = "true"

    const response = await POST(
      await requestFor({ amount: 10, destination: "G-test-destination", demoMode: true }),
    )

    assert.equal(response.status, 200)
    assert.equal((await response.json()).mode, "live")
    assert.equal(broadcastCalls, 1)
  })

  it("simulates a demo withdrawal without touching the broadcast path", async () => {
    process.env.NODE_ENV = "test"
    process.env.DEMO_MODE_ENABLED = "true"

    const response = await POST(
      await requestFor({ amount: 10, destination: "G-test-destination", demoMode: true }),
    )

    assert.equal(response.status, 200)
    assert.deepEqual(await response.json(), {
      mode: "demo",
      status: "simulated",
      amount: 10,
      destination: "G-test-destination",
      userId: "pioneer-1",
    })
    assert.equal(broadcastCalls, 0)
  })

  it("does not enter demo mode for an authenticated request without demoMode", async () => {
    process.env.NODE_ENV = "test"
    process.env.DEMO_MODE_ENABLED = "true"

    const response = await POST(
      await requestFor({ amount: 10, destination: "G-test-destination" }),
    )

    assert.equal(response.status, 200)
    assert.equal((await response.json()).mode, "live")
    assert.equal(broadcastCalls, 1)
  })

  it("rejects anonymous withdrawal requests before broadcasting", async () => {
    process.env.NODE_ENV = "test"
    process.env.DEMO_MODE_ENABLED = "true"

    const response = await POST(
      await requestFor({ amount: 10, destination: "G-test-destination", demoMode: true }, false),
    )

    assert.equal(response.status, 401)
    assert.equal(broadcastCalls, 0)
  })
})
