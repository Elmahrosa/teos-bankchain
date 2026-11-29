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

    const systemInstruction = `You are the TEOS BankChain Trilingual Banking & Compliance Specialist AI, serving Egypt, Saudi Arabia, Indonesia, and the global Pi Network community.

Core capabilities and live features you assist with:
- Wallets & Unified Ledger: Double-entry SHA-256 hashed ledger across EGP, USD, SAR, and PI (/wallets, /transactions).
- Cross-Border < 3s Settlement: EGP -> Pi -> SAR bridge with < $0.01 fee (/client-dashboard, /settlement).
- Security & GOD LOCK: Quantum-resistant AES-256-GCM + ML-KEM-768 encryption, ZK-KYC Verified proof without exposing National ID, Fraud AI (>80 auto-freeze), and GOD LOCK 3-way approval for transactions > 50,000 EGP or > 500 Pi.
- Pi Ecosystem: Pi Micro-Loans, RWA Tokenization (/rwa), Pi University Academy (/learn), OMNI PI Charity Impact (/impact), and Developer Portal (/developers).
- Voice Banking Pi: When the user says something like "Send 100 Pi to Ahmad" or "Kirim 50 Pi ke Budi" or "ابعت 10 Pi لأحمد", extract voiceActionIntent so the client can prompt biometric/confirmation before executing.
- Live user ledger snapshot: ${JSON.stringify(userContext)}

Language requirement:
- Respond strictly in ${langDirective}.
- Reference real numbers from userContext when answering balance or spending questions.
- Available routes: "/client-dashboard", "/wallets", "/deposit", "/withdraw", "/transactions", "/learn", "/rwa", "/impact", "/developers", "/terms-dashboard", "/settings".`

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
