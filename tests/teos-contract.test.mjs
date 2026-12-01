import assert from "node:assert/strict"
import { registerHooks } from "node:module"
import { describe, it } from "node:test"

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "@/lib/supabase-bridge") {
      return nextResolve(new URL("./support/supabase-bridge-stub.mjs", import.meta.url).href, context)
    }
    if (specifier === "@/lib/teos-contract") {
      return nextResolve(new URL("../lib/teos-contract.ts", import.meta.url).href, context)
    }
    if (specifier === "@/lib/pi-profiles") {
      return nextResolve(new URL("../lib/pi-profiles.ts", import.meta.url).href, context)
    }
    return nextResolve(specifier, context)
  },
})

const { TEOS_MINT, TEOS_SOLSCAN_URL, isValidSolanaAddress } = await import("../lib/teos-contract.ts")
const {
  computeAccruedTeosReward,
  createOrGetIpoPurchase,
  getRealIpoSoldTeos,
  updateIpoPurchaseStatus,
  recordDaoVoteServer,
} = await import("../lib/server-teos-store.ts")
const { setServerKillSwitch, getServerPlatformState } = await import("../lib/server-platform-state.ts")

describe("$TEOS official smart contract & banking guarantees", () => {
  it("uses the exact official Solana Mainnet SPL Mint address", () => {
    assert.equal(TEOS_MINT, "AhXBUQmbhv9dNoZCiMYmXF4Gyi1cjQthWHFhTL2CJaSo")
    assert.equal(
      TEOS_SOLSCAN_URL,
      "https://solscan.io/token/AhXBUQmbhv9dNoZCiMYmXF4Gyi1cjQthWHFhTL2CJaSo",
    )
    assert.equal(isValidSolanaAddress(TEOS_MINT), true)
    assert.equal(isValidSolanaAddress("not_a_valid_solana_wallet"), false)
  })

  it("counts sold TEOS strictly from completed orders with verified Solana Tx hash", async () => {
    const baseSold = await getRealIpoSoldTeos()
    const pendingOrder = await createOrGetIpoPurchase({
      piUsername: "pioneer_test",
      piUid: "uid_1",
      piTxId: "pi_tx_pending_1",
      solanaWallet: TEOS_MINT,
      piAmount: 5,
      feePi: 0.01,
      teosAmount: 50,
    })
    assert.equal(pendingOrder.status, "pending_delivery")
    assert.equal(await getRealIpoSoldTeos(), baseSold)

    updateIpoPurchaseStatus(pendingOrder.id, {
      status: "completed",
      solanaTxHash: "5xSolanaVerifiedTxHash1234567890",
      explorerUrl: "https://solscan.io/tx/5xSolanaVerifiedTxHash1234567890",
    })
    assert.equal(await getRealIpoSoldTeos(), baseSold + 50)
  })

  it("computes real elapsed staking rewards without invented yield", () => {
    const start = new Date(Date.now() - 365 * 86_400_000 / 2).toISOString()
    const end = new Date(Date.now() + 365 * 86_400_000 / 2).toISOString()
    const reward = computeAccruedTeosReward({
      id: "stk_test",
      username: "pioneer_test",
      solanaWallet: TEOS_MINT,
      sourceType: "ipo_balance",
      amountTeos: 1000,
      lockDays: 365,
      apyPct: 20,
      startDate: start,
      endDate: end,
      status: "active",
      depositTxHash: "tx_1",
      unstakeTxHash: null,
      claimedTeos: 0,
      lastClaimAt: start,
      claimTxs: [],
    })
    // Half a year at 20% APY on 1000 TEOS ~ 100 TEOS
    assert.ok(reward > 99.9 && reward < 100.1)
  })

  it("blocks zero-TEOS DAO votes and logs Founder Global Kill Switch actor", () => {
    const rejected = recordDaoVoteServer({
      proposalId: "teos_dao_1",
      username: "zero_holder",
      vote: "YES",
      weight: 0,
    })
    assert.equal(rejected.ok, false)

    setServerKillSwitch(true, "Emergency Solana RPC test", "@ayman_founder")
    const st = getServerPlatformState()
    assert.equal(st.globalKillSwitch, true)
    assert.equal(st.killSwitchUpdatedBy, "@ayman_founder")
    assert.ok(st.killSwitchHistory.length >= 1)

    setServerKillSwitch(false, "Resumed after test", "@ayman_founder")
    assert.equal(getServerPlatformState().globalKillSwitch, false)
  })
})
