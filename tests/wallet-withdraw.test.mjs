import assert from "node:assert/strict"
import { registerHooks } from "node:module"
import { afterEach, beforeEach, describe, it } from "node:test"

// The route uses the project's "@/" alias; Node needs an explicit file URL.
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/lib/")) {
      return nextResolve(new URL(`../lib/${specifier.slice(6)}.ts`, import.meta.url).href, context)
    }
    // Node's ESM resolver needs the explicit extension; Next.js does not.
    if (specifier === "next/server") {
      return nextResolve("next/server.js", context)
    }
    return nextResolve(specifier, context)
  },
})

// Test-only placeholder, not a production secret and never printed.
process.env.SESSION_SECRET = "test-only-withdraw-session-secret-placeholder"

const { POST } = await import("../app/api/wallet/withdraw/route.ts")
const { createPiSessionCookie, PI_SESSION_COOKIE } = await import("../lib/pi-auth-session.ts")
const { createFounderSessionCookie, FOUNDER_SESSION_COOKIE } = await import(
  "../lib/founder-session.ts"
)
const { setServerKillSwitch } = await import("../lib/server-platform-state.ts")
const { NextRequest } = await import("next/server.js")

const savedEnv = new Map(
  ["NODE_ENV", "DEMO_MODE_ENABLED"].map((name) => [name, process.env[name]]),
)

const EVM_ADDRESS = `0x${"1".repeat(40)}`
const PI_ADDRESS = `G${"A".repeat(55)}`

async function piCookie() {
  return createPiSessionCookie({
    uid: "pioneer-1",
    username: "test-pioneer",
    walletAddress: "test-wallet",
    role: "user",
    kycStatus: "pending",
  })
}

async function founderCookie() {
  return createFounderSessionCookie(
    process.env.SESSION_SECRET,
    Date.now() + 60 * 60 * 1000,
  )
}

function requestFor(body, cookies = []) {
  const headers = { "content-type": "application/json" }
  if (cookies.length > 0) headers.cookie = cookies.join("; ")
  return new NextRequest("http://localhost/api/wallet/withdraw", {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  })
}

function withdrawal(method, network) {
  return {
    asset: method,
    network,
    amount: 10,
    destinationAddress: network === "Ethereum" ? EVM_ADDRESS : PI_ADDRESS,
  }
}

beforeEach(() => {
  setServerKillSwitch(false)
})

afterEach(() => {
  setServerKillSwitch(false)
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
      requestFor(
        { ...withdrawal("PI", "Pi Mainnet"), demoMode: true },
        [`${PI_SESSION_COOKIE}=${await piCookie()}`],
      ),
    )
    const body = await response.json()

    assert.equal(response.status, 200)
    assert.equal(body.withdrawal.mode, "real")
    assert.equal(body.withdrawal.status, "Queued (On-Chain Broadcast)")
  })

  it("ignores body.demoMode in production even when the flag is true", async () => {
    process.env.NODE_ENV = "production"
    process.env.DEMO_MODE_ENABLED = "true"

    const response = await POST(
      requestFor(
        { ...withdrawal("PI", "Pi Mainnet"), demoMode: true },
        [`${PI_SESSION_COOKIE}=${await piCookie()}`],
      ),
    )
    const body = await response.json()

    assert.equal(response.status, 200)
    assert.equal(body.withdrawal.mode, "real")
  })

  it("uses demo mode when the server flag is on and the runtime is not production", async () => {
    process.env.NODE_ENV = "test"
    process.env.DEMO_MODE_ENABLED = "true"

    const response = await POST(
      requestFor({ ...withdrawal("ETH", "Ethereum"), demoMode: true }),
    )
    const body = await response.json()

    assert.equal(response.status, 200)
    assert.equal(body.withdrawal.mode, "demo")
    assert.equal(body.withdrawal.status, "Settled")
    assert.equal(body.withdrawal.piUsername, "demo_user")
  })

  it("does not enter demo mode without demoMode even when the flag is on", async () => {
    process.env.NODE_ENV = "test"
    process.env.DEMO_MODE_ENABLED = "true"

    const response = await POST(requestFor(withdrawal("PI", "Pi Mainnet")))
    assert.equal(response.status, 401)

    const authed = await POST(
      requestFor(withdrawal("PI", "Pi Mainnet"), [
        `${PI_SESSION_COOKIE}=${await piCookie()}`,
      ]),
    )
    assert.equal((await authed.json()).withdrawal.mode, "real")
  })

  it("rejects anonymous live withdrawal requests", async () => {
    process.env.NODE_ENV = "test"
    process.env.DEMO_MODE_ENABLED = "true"

    const response = await POST(requestFor(withdrawal("PI", "Pi Mainnet")))
    assert.equal(response.status, 401)
  })

  it("accepts founder sessions for live withdrawals", async () => {
    process.env.NODE_ENV = "test"
    delete process.env.DEMO_MODE_ENABLED

    const response = await POST(
      requestFor(withdrawal("PI", "Pi Mainnet"), [
        `${FOUNDER_SESSION_COOKIE}=${await founderCookie()}`,
      ]),
    )
    const body = await response.json()

    assert.equal(response.status, 200)
    assert.equal(body.withdrawal.mode, "real")
    assert.equal(body.withdrawal.piUsername, "founder_pi")
  })

  it("validates the destination address per network", async () => {
    process.env.NODE_ENV = "test"
    delete process.env.DEMO_MODE_ENABLED

    const response = await POST(
      requestFor(
        { asset: "PI", network: "Pi Mainnet", amount: 10, destinationAddress: "0x1234" },
        [`${PI_SESSION_COOKIE}=${await piCookie()}`],
      ),
    )
    assert.equal(response.status, 400)
  })

  it("rejects amounts that do not exceed the network fee", async () => {
    process.env.NODE_ENV = "test"
    delete process.env.DEMO_MODE_ENABLED

    const response = await POST(
      requestFor(
        { asset: "PI", network: "Pi Mainnet", amount: 0.01, destinationAddress: PI_ADDRESS },
        [`${PI_SESSION_COOKIE}=${await piCookie()}`],
      ),
    )
    assert.equal(response.status, 400)
  })

  it("honours the global kill switch", async () => {
    process.env.NODE_ENV = "test"
    process.env.DEMO_MODE_ENABLED = "true"
    setServerKillSwitch(true, "maintenance")

    const response = await POST(
      requestFor({ ...withdrawal("ETH", "Ethereum"), demoMode: true }),
    )
    assert.equal(response.status, 423)
  })
})
