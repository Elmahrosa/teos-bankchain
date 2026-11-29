import assert from "node:assert/strict"
import { registerHooks } from "node:module"
import { afterEach, describe, it } from "node:test"

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "@/lib/supabase-bridge") {
      return nextResolve(new URL("./support/supabase-bridge-stub.mjs", import.meta.url).href, context)
    }
    return nextResolve(specifier, context)
  },
})

const originalPinHash = process.env.FOUNDER_PIN_HASH
const originalWarn = console.warn
delete process.env.FOUNDER_PIN_HASH

// Capture the one-time startup warning emitted when configuration is absent.
const startupWarnings = []
console.warn = (...args) => startupWarnings.push(args.join(" "))

const { hashPinScrypt, isFounderPinConfigured, verifyOrClaimFounderPin } = await import(
  "../lib/pi-profiles.ts"
)

console.warn = originalWarn

afterEach(() => {
  if (originalPinHash === undefined) delete process.env.FOUNDER_PIN_HASH
  else process.env.FOUNDER_PIN_HASH = originalPinHash
  console.warn = originalWarn
})

describe("founder PIN configuration", () => {
  it("warns once at startup and fails closed when no PIN is configured", () => {
    delete process.env.FOUNDER_PIN_HASH
    assert.ok(startupWarnings.some((line) => line.includes("FOUNDER_PIN_HASH")))
    assert.equal(isFounderPinConfigured(), false)

    const result = verifyOrClaimFounderPin("123456", false)
    assert.equal(result.ok, false)
    assert.match(result.error, /not configured/i)
    assert.equal(isFounderPinConfigured(), false)
  })

  it("never allows a PIN to be claimed from a request", () => {
    delete process.env.FOUNDER_PIN_HASH
    const result = verifyOrClaimFounderPin("123456", true)
    assert.equal(result.ok, false)
    assert.match(result.error, /claims are disabled/i)
    assert.equal(isFounderPinConfigured(), false)
  })

  it("verifies only against the configured value", () => {
    process.env.FOUNDER_PIN_HASH = hashPinScrypt("123456")
    assert.equal(isFounderPinConfigured(), true)
    assert.equal(verifyOrClaimFounderPin("123456", false).ok, true)
    assert.equal(verifyOrClaimFounderPin("654321", false).ok, false)
    assert.equal(verifyOrClaimFounderPin("654321", true).ok, false)
  })
})
