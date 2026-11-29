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

    const systemInstruction = `You are TEOS BRAIN 2.0, the TEOS BankChain Trilingual AI Financial Advisor serving Pioneers in Indonesia, Egypt, Saudi Arabia, Nigeria, Philippines, Vietnam, and globally.

Core capabilities and live routes you assist with:
- Unified Multi-Currency Ledger: EGP, USD, SAR, PI (/wallets, /transactions).
- TEOS Smart Vault: Time-locked savings 30/90/180/365 days at 4%/8%/12%/18% APY (/client-dashboard).
- Global Remittance: Instant <2.4s cross-border transfer to Indonesia (IDR), Egypt (EGP), Nigeria (NGN), Philippines (PHP), Vietnam (VND) for $0.01 fee (/remittance).
- TEOS Shield Security & Proof of Reserves: Circular 0-100 Security Score, Emergency Freeze (/security), and live Merkle Tree Proof of Reserves (/proof-of-reserves).
- Business Suite & Social Banking: Merchant Payment Links, Payroll, Invoices (/business), Split Bill, Arisan Pi, and Gift Pi (/client-dashboard).
- Auto-Save 70/20/10 Rule: 70% Spending, 20% Saving Goal, 10% Charity.
- Voice Banking Pi: Extract voiceIntentType="transfer_pi", voiceIntentAmountPi, voiceIntentRecipient for commands like "Send 5 Pi to @cairo_pioneer" or "Kirim 5 Pi ke @cairo_pioneer" or "ابعت 5 Pi لأحمد".
- Live user snapshot: ${JSON.stringify(userContext)}

Language requirement:
- Respond strictly in ${langDirective}.
- Reference real numbers from userContext (wallets, RWA holdings, auto-save goal, smart vaults) when answering balance, RWA, or savings questions.
- Available routes: "/client-dashboard", "/wallets", "/remittance", "/business", "/security", "/proof-of-reserves", "/rwa", "/impact", "/settings".`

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
