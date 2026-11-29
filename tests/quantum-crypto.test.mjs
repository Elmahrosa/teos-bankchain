import assert from "node:assert/strict"
import { afterEach, describe, it } from "node:test"

const originalKey = process.env.ENCRYPTION_MASTER_KEY

// Test-only placeholder, not a production key and never printed.
const TEST_KEY = "test-only-encryption-key-placeholder"

const { encryptQuantumField, decryptQuantumField } = await import("../lib/quantum-crypto.ts")

afterEach(() => {
  if (originalKey === undefined) delete process.env.ENCRYPTION_MASTER_KEY
  else process.env.ENCRYPTION_MASTER_KEY = originalKey
})

describe("quantum field encryption key configuration", () => {
  it("fails closed when ENCRYPTION_MASTER_KEY is missing", async () => {
    delete process.env.ENCRYPTION_MASTER_KEY
    await assert.rejects(() => encryptQuantumField("placeholder-value"), /ENCRYPTION_MASTER_KEY is not set/)
  })

  it("encrypts and decrypts when the key is configured", async () => {
    process.env.ENCRYPTION_MASTER_KEY = TEST_KEY
    const envelope = await encryptQuantumField("placeholder-value")
    assert.equal(await decryptQuantumField(envelope), "placeholder-value")
  })

  it("fails closed on decryption when the key is removed", async () => {
    process.env.ENCRYPTION_MASTER_KEY = TEST_KEY
    const envelope = await encryptQuantumField("placeholder-value")
    delete process.env.ENCRYPTION_MASTER_KEY
    await assert.rejects(() => decryptQuantumField(envelope), /ENCRYPTION_MASTER_KEY is not set/)
  })
})
