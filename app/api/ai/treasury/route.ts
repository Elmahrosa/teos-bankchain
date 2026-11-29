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
              text: `Analyze TEOS Treasury Pool allocation & AML compliance state and recommend an executive rebalancing move: ${JSON.stringify(body)}`,
            },
          ],
        },
      ],
      config: {
        systemInstruction:
          "You are TEOS Treasury AI Autopilot. Keep EGP reserve >= 20% and Pi exposure <= 40% while summarizing daily AML health.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            recommendation: { type: Type.STRING },
            amlDailySummary: { type: Type.STRING },
            urgency: { type: Type.STRING },
          },
          required: ["recommendation", "amlDailySummary", "urgency"],
        },
      },
    })

    const raw = (response.text ?? "").trim()
    return NextResponse.json(JSON.parse(raw))
  } catch (error: any) {
    const msg = error?.message || "Treasury AI failed"
    return NextResponse.json({ error: msg }, { status: msg.includes("GEMINI_API_KEY") ? 503 : 500 })
  }
}
