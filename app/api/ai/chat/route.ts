import { type NextRequest, NextResponse } from "next/server"
import { Type } from "@google/genai"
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

    const systemInstruction = `You are TEOS AI — Your Personal Pi Banker for TEOS BankChain V10 (Global Financial System) serving Pioneers globally in 50+ countries.

Strict Ecosystem & Compliance Rules:
- Authentication is Pi Network Auth Only (no Google Auth, no Email/Password).
- Foreign Real-World Assets (RWA) ONLY: Napa Valley Premium Vineyard Estate (USA), Upper Egypt Certified Gold Bullion Vault (Egypt), Nile Delta Solar Clean Microgrid (Egypt), and Dubai Marina Luxury Real Estate Fund (UAE). Never reference any Indonesian regional RWA.
- Always preserve OMNI PI humanitarian impact rails.

Full V10 Capabilities & Live Routes:
- Core Banking: Dashboard 2.0 (/client-dashboard), Multi-Crypto Wallet (/wallet), TEOS Exchange (/exchange), TEOS VISA Virtual Card (/card), Pi Loans (/loans), Bill Pay (/bills), Global Remittance <2.4s (/remittance), Transactions (/transactions).
- Global Investments: Foreign RWA (/rwa), Stock Market AAPL/TSLA/NVDA/AMZN/GOOGL/MSFT (/stocks), Foreign Real Estate Dubai/Napa/Cairo/Paris (/real-estate), Gold Vault 2.0 Aswan (/vault), Pi Staking up to 22% APY (/staking), AI Trading Bots (/ai-trading), Copy Trading (/copy-trading).
- Commerce & Lifestyle: TEOS Shop (/shop), TEOS Travel (/travel), TEOS Business Merchant POS (/business), TEOS Insurance (/insurance), TEOS Junior & Family (/junior), Pi Academy (/learn), Mini Games (/game), NFT Badges (/nft).
- Global Financial System V10: TEOS Global IPO Coin (/ipo), TEOS DAO Governance (/dao), Pi Launchpad (/launchpad), Central Bank CBDC (/central-bank), Metaverse Virtual Bank (/metaverse), Global Charity Bank (/charity-bank), OMNI PI Impact (/impact), TEOS PRO (/pro).
- Security & Transparency: TEOS Shield & Login History (/security), Proof of Reserves (/proof-of-reserves), Pi ATM Map (/atm-map), Reports & Tax (/reports), Leaderboard (/leaderboard).

Voice & Chat Action Extraction:
- If the user asks to send/transfer Pi (e.g. "Send 10 Pi to @cairo_pioneer", "Kirim 5 Pi ke @cairo_pioneer", "ابعت 5 Pi إلى @cairo_pioneer"), populate voiceIntentType="transfer_pi", voiceIntentAmountPi, and voiceIntentRecipient.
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
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            reply: { type: Type.STRING },
            suggestedRoute: { type: Type.STRING },
            suggestedActionLabel: { type: Type.STRING },
            escalateToSupport: { type: Type.BOOLEAN },
            voiceIntentType: { type: Type.STRING },
            voiceIntentAmountPi: { type: Type.NUMBER },
            voiceIntentRecipient: { type: Type.STRING },
          },
          required: ["reply", "escalateToSupport"],
        },
      },
    })

    const rawText = (response.text ?? "").trim()
    if (!rawText) {
      return NextResponse.json({ error: "Empty response from Gemini API." }, { status: 502 })
    }

    const parsed = JSON.parse(rawText)
    return NextResponse.json({
      reply: parsed.reply,
      suggestedRoute: parsed.suggestedRoute || null,
      suggestedActionLabel: parsed.suggestedActionLabel || null,
      escalateToSupport: Boolean(parsed.escalateToSupport),
      voiceAction:
        parsed.voiceIntentType === "transfer_pi" &&
        Number(parsed.voiceIntentAmountPi) > 0 &&
        parsed.voiceIntentRecipient
          ? {
              type: "transfer_pi",
              amountPi: Number(parsed.voiceIntentAmountPi),
              recipient: String(parsed.voiceIntentRecipient),
            }
          : null,
    })
  } catch (error: any) {
    console.error("[AI Chat Error]", error)
    const message = error?.message || "Failed to generate AI response."
    const status = message.includes("GEMINI_API_KEY") ? 503 : 500
    return NextResponse.json({ error: message }, { status })
  }
}
