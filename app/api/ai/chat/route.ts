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
    const language: "en" | "ar" = body?.language === "ar" ? "ar" : "en"
    const userContext = body?.userContext || {}

    if (messages.length === 0) {
      return NextResponse.json({ error: "Messages array is required." }, { status: 400 })
    }

    const ai = getGeminiClient()

    const systemInstruction = `You are the TEOS BankChain Banking & Compliance Specialist AI, serving Egypt and the MENA region on the Pi Network digital banking layer.

Core capabilities and policies you know accurately:
- Wallets: Multi-currency custodial and non-custodial wallets supporting EGP, USD, SAR, and PI. Users can create wallets and swap currencies at 0.2% FX fee in /wallets.
- Deposits & Withdrawals: Tiered approval governance in EGP equivalent:
  * Auto-approved: < 10,000 EGP
  * Tier 1 (Operations): 10,000 - 100,000 EGP
  * Tier 2 (Operations + Compliance): 100,000 - 1,000,000 EGP
  * Tier 3 (Bank Admin + Compliance + Operations): > 1,000,000 EGP
- Compliance & Regulation: Central Bank of Egypt (CBE), Financial Intelligence Unit (FIU), KYC verification, AML monitoring, OFAC/EU/UN sanctions screening, and ISO-20022 settlement rails (/settlement, /dashboard, /audit).
- Support contacts: Email ayman@teosegypt.com, WhatsApp +201006167293 (Sun-Thu 9 AM - 5 PM GMT+2).
- Current user context (non-sensitive summary): ${JSON.stringify(userContext)}

Language requirement:
- Respond in ${language === "ar" ? "Arabic (clear modern standard Arabic with accurate financial terms)" : "English (concise, helpful, authoritative financial clarity)"}.
- Never invent fake transaction IDs or pretend to execute actions directly; instead guide the user and suggest the most relevant app route when helpful.
- Available app routes: "/client-dashboard", "/wallets", "/deposit", "/withdraw", "/transactions", "/dashboard", "/admin", "/settlement", "/agents", "/audit", "/terms", "/privacy". Set suggestedRoute to null if no specific page navigation is needed.`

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
            reply: {
              type: Type.STRING,
              description: "Helpful, concise response to the user in the requested language.",
            },
            suggestedRoute: {
              type: Type.STRING,
              description: "Optional relevant app route like /wallets or /deposit, or empty string if none.",
            },
            suggestedActionLabel: {
              type: Type.STRING,
              description: "Short button label for the suggested route, or empty string.",
            },
            escalateToSupport: {
              type: Type.BOOLEAN,
              description: "True if the user asks for human support, disputes, or complex account recovery.",
            },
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
    })
  } catch (error: any) {
    console.error("[AI Chat Error]", error)
    const message = error?.message || "Failed to generate AI response."
    const status = message.includes("GEMINI_API_KEY") ? 503 : 500
    return NextResponse.json({ error: message }, { status })
  }
}
