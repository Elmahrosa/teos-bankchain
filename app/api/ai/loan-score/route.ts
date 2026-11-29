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
              text: `Evaluate Pi Micro-Loan underwriting without traditional salary slip. Provide calibrated credit score (0-100) and concise rationale: ${JSON.stringify(body)}`,
            },
          ],
        },
      ],
      config: {
        systemInstruction:
          "You are the TEOS AI Micro-Loan Risk Underwriter. Assess repayment capability using Pi wallet history, transaction consistency, and ZK-KYC status.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            aiScore: { type: Type.NUMBER },
            recommendation: { type: Type.STRING },
            rationale: { type: Type.STRING },
          },
          required: ["aiScore", "recommendation", "rationale"],
        },
      },
    })

    const raw = (response.text ?? "").trim()
    return NextResponse.json(JSON.parse(raw))
  } catch (error: any) {
    const msg = error?.message || "Loan scoring failed"
    return NextResponse.json({ error: msg }, { status: msg.includes("GEMINI_API_KEY") ? 503 : 500 })
  }
}
