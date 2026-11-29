import { type NextRequest, NextResponse } from "next/server"
import { Type } from "@google/genai"
import { getGeminiClient, DEFAULT_GEMINI_MODEL } from "@/lib/gemini"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const ai = getGeminiClient()

    const response = await ai.models.generateContent({
      model: DEFAULT_GEMINI_MODEL,
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `Analyze this TEOS BankChain user's portfolio & transactions and generate a concise personal Financial Advisor insight + Pi savings projection: ${JSON.stringify(body)}`,
            },
          ],
        },
      ],
      config: {
        systemInstruction:
          "You are the TEOS AI Financial Advisor. Give actionable, personalized, realistic spending breakdown insight, Pi savings target, and RWA diversification tip based strictly on the provided wallet numbers.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            headline: { type: Type.STRING },
            spendingSummary: { type: Type.STRING },
            savingsProjectionPi: { type: Type.STRING },
            actionTip: { type: Type.STRING },
          },
          required: ["headline", "spendingSummary", "savingsProjectionPi", "actionTip"],
        },
      },
    })

    const raw = (response.text ?? "").trim()
    return NextResponse.json(JSON.parse(raw))
  } catch (error: any) {
    const msg = error?.message || "Advisor error"
    return NextResponse.json({ error: msg }, { status: msg.includes("GEMINI_API_KEY") ? 503 : 500 })
  }
}
