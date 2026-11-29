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

const {
  hashPinScrypt,
  isFounderPinConfigured,
  verifyFounderPin,
  verifyPinScrypt,
} = await import("../lib/pi-profiles.ts")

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

    const result = verifyFounderPin("123456")
    assert.equal(result.ok, false)
    assert.match(result.error, /not configured/i)
    assert.equal(isFounderPinConfigured(), false)
  })

  it("rejects a plain PIN stored in FOUNDER_PIN_HASH", () => {
    process.env.FOUNDER_PIN_HASH = "123456"
    assert.equal(isFounderPinConfigured(), false)

    const result = verifyFounderPin("123456")
    assert.equal(result.ok, false)
    assert.match(result.error, /salt:derived format/i)
    assert.match(result.error, /plain PIN values are not accepted/i)
    assert.equal(result.error.includes(process.env.FOUNDER_PIN_HASH), false)
  })

  it("rejects malformed hash values", () => {
    process.env.FOUNDER_PIN_HASH = "abc:def"
    assert.equal(isFounderPinConfigured(), false)

    const result = verifyFounderPin("123456")
    assert.equal(result.ok, false)
    assert.match(result.error, /salt:derived format/i)
    assert.equal(verifyPinScrypt("123456", process.env.FOUNDER_PIN_HASH), false)
  })

  it("accepts only a valid scrypt salt:derived hash", () => {
    process.env.FOUNDER_PIN_HASH = hashPinScrypt("123456")
    assert.equal(isFounderPinConfigured(), true)
    assert.equal(verifyFounderPin("123456").ok, true)
    assert.equal(verifyFounderPin("654321").ok, false)
  })
})
