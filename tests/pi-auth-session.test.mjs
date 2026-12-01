import assert from "node:assert/strict"
import { afterEach, describe, it } from "node:test"

const originalSecret = process.env.SESSION_SECRET

// Test-only placeholder, not a production secret and never printed.
const TEST_SECRET = "test-only-session-secret-placeholder"

const { createPiSessionCookie, verifyPiSessionCookie } = await import("../lib/pi-auth-session.ts")

const session = {
  uid: "test-uid",
  username: "test-pioneer",
  walletAddress: "test-wallet",
  role: "user",
  kycStatus: "pending",
}

afterEach(() => {
  if (originalSecret === undefined) delete process.env.SESSION_SECRET
  else process.env.SESSION_SECRET = originalSecret
})

describe("Pi session signing secret", () => {
  it("fails closed when SESSION_SECRET is missing", async () => {
    delete process.env.SESSION_SECRET
    await assert.rejects(() => createPiSessionCookie(session), /SESSION_SECRET is not configured/)
    assert.equal(await verifyPiSessionCookie("anything"), null)
  })

  it("roundtrips a signed cookie when SESSION_SECRET is configured", async () => {
    process.env.SESSION_SECRET = TEST_SECRET
    const cookie = await createPiSessionCookie(session)
    const verified = await verifyPiSessionCookie(cookie)
    assert.equal(verified?.uid, session.uid)
    assert.equal(verified?.username, session.username)
  })

  it("rejects a cookie signed with a different secret", async () => {
    process.env.SESSION_SECRET = TEST_SECRET
    const cookie = await createPiSessionCookie(session)
    process.env.SESSION_SECRET = `${TEST_SECRET}-different`
    assert.equal(await verifyPiSessionCookie(cookie), null)
  })

  it("never puts a Pi access token in the cookie payload", async () => {
    process.env.SESSION_SECRET = TEST_SECRET
    // Test-only placeholder, never used against Pi and never printed.
    const token = "test-only-token-that-must-not-leak"
    const cookie = await createPiSessionCookie({ ...session, piAccessToken: token })

    assert.equal(cookie.includes(token), false)
    const payload = cookie.split(".")[0]
    const decoded = Buffer.from(payload.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8")
    assert.equal(decoded.includes(token), false)
    assert.equal(Object.hasOwn(JSON.parse(decoded), "piAccessToken"), false)
  })

  it("rejects a tampered cookie payload", async () => {
    process.env.SESSION_SECRET = TEST_SECRET
    const cookie = await createPiSessionCookie(session)
    const [payload, signature] = cookie.split(".")
    const replacement = payload[0] === "A" ? "B" : "A"
    const tampered = `${replacement}${payload.slice(1)}.${signature}`

    assert.equal(await verifyPiSessionCookie(tampered), null)
  })
})
