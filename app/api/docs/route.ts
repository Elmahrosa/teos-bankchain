import { NextResponse } from "next/server"

export async function GET() {
  const spec = {
    openapi: "3.1.0",
    info: {
      title: "TEOS BankChain Open Banking & Pi Settlement API",
      version: "2.3.0",
      description:
        "ISO-20022 compliant multi-currency banking, <3s cross-border EGP->Pi->SAR settlement, and Pi Developer Gateway APIs.",
      contact: {
        name: "TEOS Egypt Engineering",
        email: "ayman@teosegypt.com",
      },
    },
    servers: [{ url: "/", description: "Active TEOS BankChain Node" }],
    "x-iso20022-messages": {
      "pacs.008.001.08": "FI-to-FI Customer Credit Transfer (Retail & Pi Bridge)",
      "pacs.009.001.08": "Financial Institution Credit Transfer (Treasury Liquidity)",
      "camt.054.001.08": "Bank-to-Customer Debit/Credit Notification",
      "fxtr.014.001.04": "Foreign Exchange Trade Instruction (EGP/USD/SAR/PI)",
    },
    paths: {
      "/api/pi/pay": {
        post: {
          summary: "Execute Pi Merchant Payment (Sandbox / Mainnet)",
          parameters: [{ name: "x-api-key", in: "header", required: true, schema: { type: "string" } }],
          responses: { "200": { description: "Payment settled" }, "429": { description: "Monthly 10k free quota exceeded" } },
        },
      },
      "/api/pi/status": {
        get: {
          summary: "Get Pi Gateway & Liquidity Pool Health",
          responses: { "200": { description: "Gateway status & TVL metrics" } },
        },
      },
      "/api/pi/swap": {
        post: {
          summary: "Instant Pi <-> Fiat Conversion",
          responses: { "200": { description: "Converted net amount and fee" } },
        },
      },
      "/api/pi/rate": {
        get: {
          summary: "Fetch Live Pi Oracle Exchange Rates (EGP, USD, SAR, IDR)",
          responses: { "200": { description: "Oracle FX feed" } },
        },
      },
      "/api/settlement/initiate": {
        post: {
          summary: "Initiate <3s Cross-Border EGP -> Pi -> SAR Settlement",
          responses: { "200": { description: "Settlement session created" } },
        },
      },
      "/api/settlement/confirm": {
        post: {
          summary: "Advance & Confirm Cross-Border Pi Settlement Step",
          responses: { "200": { description: "Updated settlement timeline" } },
        },
      },
      "/api/settlement/status": {
        get: {
          summary: "Poll Cross-Border Remittance Tracker",
          responses: { "200": { description: "Real-time settlement tracker" } },
        },
      },
      "/api/v1/ledger": {
        get: {
          summary: "Retrieve ISO-20022 Double-Entry Ledger Summary",
          responses: { "200": { description: "Immutable ledger stream" } },
        },
      },
    },
  }

  return NextResponse.json(spec, {
    headers: {
      "Cache-Control": "no-store",
    },
  })
}
