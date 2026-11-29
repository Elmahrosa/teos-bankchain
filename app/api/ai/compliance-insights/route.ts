import { type NextRequest, NextResponse } from "next/server"
import { Type } from "@google/genai"
import { getGeminiClient, DEFAULT_GEMINI_MODEL } from "@/lib/gemini"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { alerts = [], transactions = [], metrics = {}, language = "en" } = body || {}

    const ai = getGeminiClient()

    const prompt = `Analyze the following live TEOS BankChain operational snapshot and provide a rigorous AML/KYC compliance & risk assessment.

Metrics: ${JSON.stringify(metrics)}
Open/Recent Compliance Alerts: ${JSON.stringify(alerts.slice(0, 12))}
Monitored Transactions: ${JSON.stringify(transactions.slice(0, 15))}

Respond in ${language === "ar" ? "Arabic" : "English"}. Keep recommendations grounded strictly in the provided data.`

    const response = await ai.models.generateContent({
      model: DEFAULT_GEMINI_MODEL,
      contents: prompt,
      config: {
        systemInstruction:
          "You are Chief Risk & Compliance Officer AI for TEOS BankChain (CBE / FIU / ISO-20022 compliant). Produce concise, actionable risk briefings without fabricating external metrics.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            executiveSummary: {
              type: Type.STRING,
              description: "2-3 sentence executive synthesis of current compliance and transaction risk posture.",
            },
            riskPosture: {
              type: Type.STRING,
              description: "One of: low, elevated, high, critical.",
            },
            priorityActions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  rationale: { type: Type.STRING },
                  severity: { type: Type.STRING },
                },
                required: ["title", "rationale", "severity"],
              },
            },
            amlPatternFindings: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
          required: ["executiveSummary", "riskPosture", "priorityActions", "amlPatternFindings"],
        },
      },
    })

    const rawText = (response.text ?? "").trim()
    if (!rawText) {
      return NextResponse.json({ error: "Empty response from Gemini API." }, { status: 502 })
    }

    return NextResponse.json(JSON.parse(rawText))
  } catch (error: any) {
    console.error("[AI Compliance Insights Error]", error)
    const message = error?.message || "Failed to generate compliance insights."
    const status = message.includes("GEMINI_API_KEY") ? 503 : 500
    return NextResponse.json({ error: message }, { status })
  }
}
