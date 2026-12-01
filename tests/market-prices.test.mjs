import assert from "node:assert/strict"
import { describe, it, afterEach } from "node:test"
import { getMarketPricesSnapshot } from "../lib/server-market-prices.ts"
import {
  clearClientMarketCache,
  fetchDualModeMarketPrices,
} from "../lib/client-market-fallback.ts"

const originalFetch = globalThis.fetch

afterEach(() => {
  globalThis.fetch = originalFetch
  const g = globalThis
  g.__teosMarketPricesCache = null
  g.__teosFxCache = null
  g.__teosClientMarketCache = null
  g.__teosLastSuccessTime = null
  clearClientMarketCache()
})

describe("/api/market/prices V11.2 fallback & 30s cache", () => {
  it("falls back from CoinGecko -> OKX Public -> Gate.io without calling Binance for Pi and caches for 30s", async () => {
    const calledUrls = []
    globalThis.fetch = async (url) => {
      const target = String(url)
      calledUrls.push(target)

      if (target.includes("api.coingecko.com") && target.includes("pi-network")) {
        return new Response("Rate limit", { status: 429 })
      }
      if (target.includes("www.okx.com/api/v5/market/ticker?instId=PI-USDT")) {
        return new Response("OKX unavailable", { status: 503 })
      }
      if (target.includes("api.gateio.ws/api/v4/spot/tickers?currency_pair=PI_USDT")) {
        return new Response(JSON.stringify([{ last: "0.0512", change_percentage: "1.45" }]), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        })
      }
      if (target.includes("api.coingecko.com") && target.includes("ids=pax-gold")) {
        return new Response(
          JSON.stringify({ "pax-gold": { usd: 3660.5, usd_24h_change: 0.42 } }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        )
      }
      if (target.includes("www.okx.com/api/v5/market/ticker?instId=BTC-USDT")) {
        return new Response(
          JSON.stringify({ code: "0", data: [{ last: "61200", open24h: "60000" }] }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        )
      }
      if (target.includes("www.okx.com/api/v5/market/ticker?instId=ETH-USDT")) {
        return new Response(
          JSON.stringify({ code: "0", data: [{ last: "1720", open24h: "1700" }] }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        )
      }
      return new Response("Unavailable", { status: 503 })
    }

    const live = await getMarketPricesSnapshot(true)
    assert.equal(live.status, "LIVE")
    assert.equal(live.mode, "Server")
    assert.equal(live.pi.price, 0.0512)
    assert.equal(live.pi.source, "Gate.io Public")
    assert.equal(live.paxg.price, 3660.5)
    assert.equal(live.paxg.source, "CoinGecko")
    assert.equal(live.btc.price, 61200)
    assert.equal(live.eth.price, 1720)
    assert.equal(calledUrls.some((u) => u.includes("binance.com")), false)

    // Subsequent call within 30s hits cache without invoking upstream fetch
    const callsBeforeCache = calledUrls.length
    const cached = await getMarketPricesSnapshot(false)
    assert.equal(cached.status, "CACHED")
    assert.equal(cached.pi.price, 0.0512)
    assert.equal(calledUrls.length, callsBeforeCache)
  })

  it("returns OFFLINE status when all upstream providers fail and never caches failure", async () => {
    globalThis.fetch = async () => new Response("Offline", { status: 503 })
    const offline = await getMarketPricesSnapshot(true)
    assert.equal(offline.status, "OFFLINE")
    assert.equal(offline.mode, "Offline")
    assert.equal(offline.pi.price, null)
    assert.equal(offline.paxg.price, null)
    assert.equal(globalThis.__teosMarketPricesCache, null)
  })
})

describe("V11.3 dual-mode Server + Client Fallback", () => {
  it("falls back to Mode B CoinGecko when Mode A server times out, caches only success, and clears cache on force retry", async () => {
    let calls = 0
    globalThis.fetch = async (url, init) => {
      calls += 1
      const target = String(url)
      if (target.startsWith("/api/market/prices")) {
        return new Promise((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => {
            const err = new Error("Aborted")
            err.name = "AbortError"
            reject(err)
          })
        })
      }
      if (target.includes("api.coingecko.com")) {
        return new Response(
          JSON.stringify({
            "pi-network": { usd: 0.0495, usd_24h_change: 1.25 },
            "pax-gold": { usd: 3655.0, usd_24h_change: 0.5 },
            bitcoin: { usd: 62000, usd_24h_change: 2.1 },
            ethereum: { usd: 1750, usd_24h_change: 1.8 },
            tether: { usd: 1.0, usd_24h_change: 0.0 },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        )
      }
      if (target.includes("open.er-api.com/v6/latest/USD")) {
        return new Response(
          JSON.stringify({
            rates: { IDR: 18350, EGP: 54.4, NGN: 1370, PHP: 63.7, SAR: 3.75, EUR: 0.92, AED: 3.67 },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        )
      }
      return new Response("Unexpected", { status: 404 })
    }

    const first = await fetchDualModeMarketPrices({ force: false, serverTimeoutMs: 40, clientTimeoutMs: 500 })
    assert.equal(first.payload.mode, "Client Fallback")
    assert.equal(first.payload.status, "LIVE")
    assert.equal(first.payload.pi.price, 0.0495)
    assert.equal(first.payload.pi.source, "CoinGecko")
    assert.equal(first.payload.paxg.price, 3655.0)
    assert.equal(first.payload.fx?.rates?.EGP, 54.4)
    assert.equal(first.payload.fx?.rates?.IDR, 18350)
    assert.equal(first.diagnostics.mode, "Client Fallback")
    assert.ok(first.diagnostics.lastError?.includes("timeout"))
    assert.ok(first.diagnostics.lastSuccessTime)

    // Within 30s returns cached without hitting network
    const callsAfterFirst = calls
    const cached = await fetchDualModeMarketPrices({ force: false, serverTimeoutMs: 40 })
    assert.equal(cached.payload.status, "CACHED")
    assert.equal(calls, callsAfterFirst)

    // Force retry clears cache and re-fetches
    const retried = await fetchDualModeMarketPrices({ force: true, serverTimeoutMs: 40, clientTimeoutMs: 500 })
    assert.equal(retried.payload.status, "LIVE")
    assert.ok(calls > callsAfterFirst)
  })

  it("falls back to OKX on Mode B when CoinGecko fails, and never caches when both fail", async () => {
    globalThis.fetch = async (url) => {
      const target = String(url)
      if (target.startsWith("/api/market/prices")) {
        return new Response("Server unavailable", { status: 504 })
      }
      if (target.includes("api.coingecko.com")) {
        return new Response("CG rate limit", { status: 429 })
      }
      if (target.includes("api.okx.com/api/v5/market/ticker?instId=PI-USDT")) {
        return new Response(
          JSON.stringify({ code: "0", data: [{ last: "0.0501", open24h: "0.0500" }] }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        )
      }
      return new Response("Offline", { status: 503 })
    }

    const okxFallback = await fetchDualModeMarketPrices({ force: true, serverTimeoutMs: 500 })
    assert.equal(okxFallback.payload.mode, "Client Fallback")
    assert.equal(okxFallback.payload.pi.price, 0.0501)
    assert.equal(okxFallback.payload.pi.source, "OKX")

    // Now simulate full failure and ensure failed result is NOT cached
    globalThis.fetch = async () => new Response("Offline", { status: 503 })
    const failed = await fetchDualModeMarketPrices({ force: true, serverTimeoutMs: 200, clientTimeoutMs: 200 })
    assert.equal(failed.payload.status, "OFFLINE")
    assert.equal(failed.diagnostics.mode, "Offline")
    assert.equal(globalThis.__teosClientMarketCache, null)
  })
})

