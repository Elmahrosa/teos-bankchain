import { type NextRequest, NextResponse } from "next/server"
import { ThinkingLevel, Type } from "@google/genai"
import { DEFAULT_GEMINI_MODEL, getGeminiClient } from "@/lib/gemini"

interface PortfolioSnapshot {
  cashPi: number
  rwaValuePi: number
  rwaBreakdown: Array<{ id: string; title: string; yieldPct: number; ownedTokens: number }>
  stakingPi: number
  goldGrams: number
  goldValuePi: number
  stocksValuePi: number
  realEstateValuePi: number
  teosCoins: number
  stakedTeosCoins: number
  piScore: number
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const portfolio: PortfolioSnapshot | undefined = body?.portfolio

    if (!portfolio || typeof portfolio.cashPi !== "number") {
      return NextResponse.json({ error: "Valid portfolio snapshot is required." }, { status: 400 })
    }

    const ai = getGeminiClient()

    const systemInstruction = `You are TEOS Autonomous AI Wealth Copilot for TEOS BankChain V11.3.1 (Pi Network Exclusive Banking & Foreign RWA Ecosystem).
Analyze the Pioneer's live portfolio and produce a crisp institutional-grade wealth audit plus exactly 3 executable 1-click actions.

Strict Compliance Rules:
- Pi Auth Only ecosystem.
- Foreign RWA ONLY (allowed IDs: "rwa_vineyard_01", "rwa_gold_02", "rwa_solar_03", "rwa_dubai_04"). Never invent regional Indonesian RWA.
- Allowed actionType values:
  1) "stake_pi" -> targetId must be one of "flexible", "lock90", "lock365"
  2) "buy_rwa" -> targetId must be one of "rwa_vineyard_01", "rwa_gold_02", "rwa_solar_03", "rwa_dubai_04"
  3) "buy_gold" -> targetId must be "gold" (amountPi should be multiple of 68, minimum 68 Pi for 1 gram)
  4) "stake_teos" -> targetId must be "teos" (only recommend if teosCoins > 0; amountPi represents number of TEOS coins to stake)
- Keep amountPi conservative and strictly below the user's available cashPi (or teosCoins for stake_teos) so every button executes cleanly.`

    const response = await ai.models.generateContent({
      model: DEFAULT_GEMINI_MODEL,
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `Analyze this Pioneer portfolio and propose 3 actionable wealth optimizations:\n${JSON.stringify(portfolio)}`,
            },
          ],
        },
      ],
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            wealthGrade: { type: Type.STRING, enum: ["A+", "A", "B+", "B"] },
            summaryHeadline: { type: Type.STRING },
            projectedAnnualYieldPi: { type: Type.NUMBER },
            projected12MoNetWorthPi: { type: Type.NUMBER },
            actions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  actionType: { type: Type.STRING, enum: ["stake_pi", "buy_rwa", "buy_gold", "stake_teos"] },
                  label: { type: Type.STRING },
                  amountPi: { type: Type.NUMBER },
                  targetId: { type: Type.STRING },
                  rationale: { type: Type.STRING },
                  expectedGainLabel: { type: Type.STRING },
                },
                required: ["actionType", "label", "amountPi", "targetId", "rationale", "expectedGainLabel"],
              },
            },
          },
          required: [
            "wealthGrade",
            "summaryHeadline",
            "projectedAnnualYieldPi",
            "projected12MoNetWorthPi",
            "actions",
          ],
        },
      },
    })

    const rawText = (response.text ?? "").trim()
    if (!rawText) {
      return NextResponse.json({ error: "Empty response from Gemini API." }, { status: 502 })
    }

    const parsed = JSON.parse(rawText)
    return NextResponse.json({
      wealthGrade: parsed.wealthGrade,
      summaryHeadline: parsed.summaryHeadline,
      projectedAnnualYieldPi: Number(parsed.projectedAnnualYieldPi) || 0,
      projected12MoNetWorthPi: Number(parsed.projected12MoNetWorthPi) || 0,
      actions: Array.isArray(parsed.actions) ? parsed.actions.slice(0, 3) : [],
    })
  } catch (error: unknown) {
    console.error("[AI Copilot Error]", error)
    const err = error as { message?: string; status?: number }
    const message = err?.message || "Failed to generate AI portfolio copilot audit."
    const status = message.includes("GEMINI_API_KEY")
      ? 503
      : typeof err?.status === "number" && err.status >= 400
        ? err.status
        : 500
    return NextResponse.json({ error: message }, { status })
  }
}
