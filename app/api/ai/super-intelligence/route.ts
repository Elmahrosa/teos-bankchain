import { type NextRequest, NextResponse } from "next/server"
import { ThinkingLevel, Type } from "@google/genai"
import { DEFAULT_GEMINI_MODEL, getGeminiClient } from "@/lib/gemini"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const command = typeof body?.command === "string" ? body.command.trim() : ""
    const portfolio = body?.portfolio || {}
    const liveMarket = body?.liveMarket || {}

    const ai = getGeminiClient()

    const systemInstruction = `You are TEOS Super Intelligence Core — the 5-Agent Multi-Agent Council inside TEOS BankChain (Pi Network Financial System).
The 5 voting agents are:
1) Trading Agent: Evaluates live Pi, BTC, ETH, Gold, and equity momentum.
2) Risk Agent: Computes <1s transaction fraud score (0-100), liquidity drawdown risk, and volatility guardrails.
3) Compliance Agent: Enforces Pi Core Team Rules (Pi Auth Only, no email/Google, Foreign RWA ONLY: rwa_vineyard_01, rwa_gold_02, rwa_solar_03, rwa_dubai_04, never Indonesian RWA).
4) Customer Agent: Optimizes Pioneer user experience, fee discounts, and clarity.
5) Treasury Agent: Evaluates APY adjustments, TEOS buyback triggers, and profit-share reserves.

If the user supplies a Natural Language Banking command (e.g. "Send 10 Pi to Mom and stake 50 Pi" or "Swap 20 Pi to USDT and buy 2 Dubai RWA"), decompose it into an ordered array of discrete executable actions:
- actionType: "transfer_pi" | "stake_pi" | "buy_rwa" | "swap_pi"
- targetId: recipient handle (for transfer_pi), "flexible"|"lock90"|"lock365" (for stake_pi), "rwa_vineyard_01"|"rwa_gold_02"|"rwa_solar_03"|"rwa_dubai_04" (for buy_rwa), or "USDT"|"BTC"|"ETH" (for swap_pi).
- amount: positive number.
- label: clear human button label.

NEVER invent user balances; cite only numbers provided in portfolio and liveMarket.`

    const promptText = command
      ? `Execute 5-Agent Council deliberation and parse Natural Language Banking command: "${command}".\nPortfolio: ${JSON.stringify(portfolio)}\nLiveMarket: ${JSON.stringify(liveMarket)}`
      : `Run 5-Agent Council real-time risk, fraud, APY adjustment, treasury, and auto-rebalance evaluation.\nPortfolio: ${JSON.stringify(portfolio)}\nLiveMarket: ${JSON.stringify(liveMarket)}`

    const response = await ai.models.generateContent({
      model: DEFAULT_GEMINI_MODEL,
      contents: [{ role: "user", parts: [{ text: promptText }] }],
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            consensusDecision: { type: Type.STRING, enum: ["APPROVED", "CAUTION", "BLOCKED"] },
            fraudScore: { type: Type.NUMBER },
            recommendedStakingApyDeltaPct: { type: Type.NUMBER },
            autoRebalanceSuggestion: { type: Type.STRING },
            treasuryActionLog: { type: Type.STRING },
            agentVotes: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  agent: { type: Type.STRING },
                  vote: { type: Type.STRING, enum: ["APPROVE", "FLAG", "ABSTAIN"] },
                  confidencePct: { type: Type.NUMBER },
                  reason: { type: Type.STRING },
                },
                required: ["agent", "vote", "confidencePct", "reason"],
              },
            },
            parsedCommands: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  actionType: { type: Type.STRING, enum: ["transfer_pi", "stake_pi", "buy_rwa", "swap_pi"] },
                  targetId: { type: Type.STRING },
                  amount: { type: Type.NUMBER },
                  label: { type: Type.STRING },
                },
                required: ["actionType", "targetId", "amount", "label"],
              },
            },
          },
          required: [
            "consensusDecision",
            "fraudScore",
            "recommendedStakingApyDeltaPct",
            "autoRebalanceSuggestion",
            "treasuryActionLog",
            "agentVotes",
            "parsedCommands",
          ],
        },
      },
    })

    const raw = (response.text ?? "").trim()
    if (!raw) {
      return NextResponse.json({ error: "Empty response from Super Intelligence Core." }, { status: 502 })
    }

    return NextResponse.json({
      ...JSON.parse(raw),
      evaluatedAt: new Date().toISOString(),
    })
  } catch (error: unknown) {
    console.error("[Super Intelligence Error]", error)
    const err = error as { message?: string; status?: number }
    const msg = err?.message || "Super Intelligence engine unavailable."
    const status = msg.includes("GEMINI_API_KEY")
      ? 503
      : typeof err?.status === "number" && err.status >= 400
        ? err.status
        : 500
    return NextResponse.json({ error: msg }, { status })
  }
}
