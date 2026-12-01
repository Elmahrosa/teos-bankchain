import { type NextRequest, NextResponse } from "next/server"
import { ThinkingLevel, Type } from "@google/genai"
import { getGeminiClient, DEFAULT_GEMINI_MODEL } from "@/lib/gemini"

interface ChatTurn {
  role: "user" | "assistant" | "system"
  content: string
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const messages: ChatTurn[] = Array.isArray(body?.messages) ? body.messages : []
    const language: "en" | "ar" | "id" =
      body?.language === "ar" ? "ar" : body?.language === "id" ? "id" : "en"
    const userContext = body?.userContext || {}

    if (messages.length === 0) {
      return NextResponse.json({ error: "Messages array is required." }, { status: 400 })
    }

    const ai = getGeminiClient()

    const langDirective =
      language === "ar"
        ? "Arabic in natural Egyptian dialect blended with crisp financial accuracy (مصري واضح ومحترف)"
        : language === "id"
          ? "Indonesian (Bahasa Indonesia yang ramah, jelas, dan akurat secara finansial)"
          : "English (concise, helpful, authoritative financial clarity)"

    const systemInstruction = `You are TEOS AI — Your Personal Pi Banker for TEOS BankChain V11.3.1 (Global Financial System) serving Pioneers globally in 50+ countries.

Strict Ecosystem & Compliance Rules:
- Authentication is Pi Network Auth Only (no Google Auth, no Email/Password).
- Foreign Real-World Assets (RWA) ONLY: Napa Valley Premium Vineyard Estate (rwa_vineyard_01, USA), Upper Egypt Certified Gold Bullion Vault (rwa_gold_02, Egypt), Nile Delta Solar Clean Microgrid (rwa_solar_03, Egypt), and Dubai Marina Luxury Real Estate Fund (rwa_dubai_04, UAE). Never reference any Indonesian regional RWA.
- Always preserve OMNI PI humanitarian impact rails.

Full V11.3.1 Capabilities & Live Routes:
- Core Banking: Dashboard 2.0 (/client-dashboard), Multi-Crypto Wallet (/wallet), TEOS Exchange (/exchange), TEOS VISA Virtual Card (/card), Pi Loans (/loans), Bill Pay (/bills), Global Remittance <2.4s (/remittance), Transactions (/transactions).
- Global Investments: Foreign RWA (/rwa), Stock Market AAPL/TSLA/NVDA/AMZN/GOOGL/MSFT (/stocks), Foreign Real Estate Dubai/Napa/Cairo/Paris (/real-estate), Gold Vault 2.0 Aswan (/vault), Pi Staking up to 22% APY (/staking), AI Trading Bots (/ai-trading), Copy Trading (/copy-trading).
- Commerce & Lifestyle: TEOS Shop (/shop), TEOS Travel (/travel), TEOS Business Merchant POS (/business), TEOS Insurance (/insurance), TEOS Junior & Family (/junior), Pi Academy (/learn), Mini Games (/game), NFT Badges (/nft).
- Global Financial System V11.3.1: TEOS Global IPO Coin (/ipo), TEOS DAO Governance (/dao), Pi Launchpad (/launchpad), Central Bank CBDC (/central-bank), Metaverse Virtual Bank (/metaverse), Global Charity Bank (/charity-bank), OMNI PI Impact (/impact), TEOS PRO (/pro).
- Security & Transparency: TEOS Shield & Login History (/security), Proof of Reserves (/proof-of-reserves), Pi ATM Map (/atm-map), Reports & Tax (/reports), Leaderboard (/leaderboard).

Multi-Action Transactional Command Extraction:
- Transfer Pi ("Send 10 Pi to @cairo_pioneer"): voiceIntentType="transfer_pi", voiceIntentAmountPi=10, voiceIntentRecipient="@cairo_pioneer".
- Stake Pi ("Stake 50 Pi" / "Stake 100 Pi for 1 year"): voiceIntentType="stake_pi", voiceIntentAmountPi=50, voiceIntentTargetId="flexible"|"lock90"|"lock365" (default "lock90").
- Buy Foreign RWA ("Buy 3 Dubai RWA" / "Buy 2 Gold tokens"): voiceIntentType="buy_rwa", voiceIntentAmountPi=3 (token count), voiceIntentTargetId="rwa_vineyard_01"|"rwa_gold_02"|"rwa_solar_03"|"rwa_dubai_04".
- Swap Pi ("Swap 10 Pi to USDT"): voiceIntentType="swap_pi", voiceIntentAmountPi=10, voiceIntentTargetId="USDT"|"BTC"|"ETH"|"USD"|"EUR".
- Otherwise set voiceIntentType="none".
- Live user snapshot: ${JSON.stringify(userContext)}

Language requirement:
- Respond strictly in ${langDirective}.
- Cite actual userContext metrics (wallet balances, RWA count, TEOS Coins, Pi Score) whenever relevant.`

    const contents = messages
      .filter((m) => m.role === "user" || m.role === "assistant")
      .slice(-12)
      .map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }],
      }))

    const response = await ai.models.generateContent({
      model: DEFAULT_GEMINI_MODEL,
      contents,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            reply: { type: Type.STRING },
            suggestedRoute: { type: Type.STRING },
            suggestedActionLabel: { type: Type.STRING },
            escalateToSupport: { type: Type.BOOLEAN },
            voiceIntentType: { type: Type.STRING, enum: ["none", "transfer_pi", "stake_pi", "buy_rwa", "swap_pi"] },
            voiceIntentAmountPi: { type: Type.NUMBER },
            voiceIntentRecipient: { type: Type.STRING },
            voiceIntentTargetId: { type: Type.STRING },
          },
          required: ["reply", "escalateToSupport", "voiceIntentType"],
        },
      },
    })

    const rawText = (response.text ?? "").trim()
    if (!rawText) {
      return NextResponse.json({ error: "Empty response from Gemini API." }, { status: 502 })
    }

    const parsed = JSON.parse(rawText)
    let voiceAction: Record<string, unknown> | null = null
    const amt = Number(parsed.voiceIntentAmountPi)

    if (parsed.voiceIntentType === "transfer_pi" && amt > 0 && parsed.voiceIntentRecipient) {
      voiceAction = {
        type: "transfer_pi",
        amountPi: amt,
        recipient: String(parsed.voiceIntentRecipient),
      }
    } else if (parsed.voiceIntentType === "stake_pi" && amt > 0) {
      voiceAction = {
        type: "stake_pi",
        amountPi: amt,
        targetId: parsed.voiceIntentTargetId || "lock90",
      }
    } else if (parsed.voiceIntentType === "buy_rwa" && amt > 0) {
      voiceAction = {
        type: "buy_rwa",
        amountPi: Math.max(1, Math.round(amt)),
        targetId: parsed.voiceIntentTargetId || "rwa_solar_03",
      }
    } else if (parsed.voiceIntentType === "swap_pi" && amt > 0) {
      voiceAction = {
        type: "swap_pi",
        amountPi: amt,
        targetId: parsed.voiceIntentTargetId || "USDT",
      }
    }

    return NextResponse.json({
      reply: parsed.reply,
      suggestedRoute: parsed.suggestedRoute || null,
      suggestedActionLabel: parsed.suggestedActionLabel || null,
      escalateToSupport: Boolean(parsed.escalateToSupport),
      voiceAction,
    })
  } catch (error: unknown) {
    console.error("[AI Chat Error]", error)
    const err = error as { message?: string; status?: number }
    const message = err?.message || "Failed to generate AI response."
    const status = message.includes("GEMINI_API_KEY")
      ? 503
      : typeof err?.status === "number" && err.status >= 400
        ? err.status
        : 500
    return NextResponse.json({ error: message }, { status })
  }
}
