import assert from "node:assert/strict"
import { describe, it, afterEach } from "node:test"
import { getMarketPricesSnapshot } from "../lib/server-market-prices.ts"

const originalFetch = globalThis.fetch

afterEach(() => {
  globalThis.fetch = originalFetch
  const g = globalThis
  g.__teosMarketPricesCache = null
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

  it("returns OFFLINE status when all upstream providers fail", async () => {
    globalThis.fetch = async () => new Response("Offline", { status: 503 })
    const offline = await getMarketPricesSnapshot(true)
    assert.equal(offline.status, "OFFLINE")
    assert.equal(offline.pi.price, null)
    assert.equal(offline.paxg.price, null)
  })
})
