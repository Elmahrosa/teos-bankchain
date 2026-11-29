// AI Anti-Fraud Engine + GOD LOCK 3-Way Governance + AML Structuring Detector
import type { Currency } from "@/lib/wallet"

export interface FraudEvaluationInput {
  amountEGP: number
  amountPI: number
  userAvgEGP: number
  currency: Currency
  type: "deposit" | "withdrawal" | "transfer" | "fx_swap"
  hourLocal?: number
  countryMismatch?: boolean
  newDevice?: boolean
  velocityLastHour?: number
}

export interface FraudEvaluationResult {
  score: number
  action: "allow" | "review" | "auto_freeze"
  requiresBiometric: boolean
  reasons: string[]
  evaluatedAt: string
}

export interface GodLockEvaluation {
  triggered: boolean
  status: "INTACT" | "CHECKING" | "LOCKED"
  approvals: {
    userConfirmed: boolean
    aiFraudClear: boolean // fraudScore < 30
    authorityOrTrustedAccount: boolean // founder/agent approval OR accountAgeDays > 90
  }
  thresholdReason: string | null
}

export function evaluateFraudRisk(input: FraudEvaluationInput): FraudEvaluationResult {
  let score = 6
  const reasons: string[] = []

  // 1. Amount vs User Historical Average
  if (input.userAvgEGP > 0 && input.amountEGP > input.userAvgEGP * 5) {
    score += 34
    reasons.push("Amount exceeds 5x historical account baseline")
  } else if (input.amountEGP > 50_000) {
    score += 22
    reasons.push("High-value threshold (>50,000 EGP)")
  }

  // 2. Off-hours anomaly (00:00 - 04:59)
  const hour = input.hourLocal ?? new Date().getHours()
  if (hour >= 0 && hour < 5 && input.amountEGP > 10_000) {
    score += 18
    reasons.push("Unusual nocturnal transfer window")
  }

  // 3. Location / geo corridor mismatch
  if (input.countryMismatch) {
    score += 24
    reasons.push("Cross-region IP/Corridor mismatch")
  }

  // 4. Unrecognized device
  if (input.newDevice) {
    score += 22
    reasons.push("New unverified device fingerprint")
  }

  // 5. Velocity burst
  if ((input.velocityLastHour ?? 0) >= 4) {
    score += 25
    reasons.push("Rapid transaction velocity burst (>=4/hr)")
  }

  // 6. Outbound direction weighting
  if (input.type === "withdrawal") {
    score += 8
  }

  const finalScore = Math.min(99, Math.max(2, score))
  const action: FraudEvaluationResult["action"] =
    finalScore > 80 ? "auto_freeze" : finalScore >= 50 ? "review" : "allow"

  return {
    score: finalScore,
    action,
    requiresBiometric: finalScore > 80,
    reasons,
    evaluatedAt: new Date().toISOString(),
  }
}

export function evaluateGodLock(params: {
  amountEGP: number
  amountPI: number
  fraudScore: number
  userConfirmed: boolean
  staffApproved: boolean
  accountAgeDays: number
}): GodLockEvaluation {
  const triggered = params.amountEGP > 50_000 || params.amountPI > 500
  if (!triggered) {
    return {
      triggered: false,
      status: "INTACT",
      approvals: {
        userConfirmed: true,
        aiFraudClear: params.fraudScore < 30,
        authorityOrTrustedAccount: true,
      },
      thresholdReason: null,
    }
  }

  const aiFraudClear = params.fraudScore < 30
  const authorityOrTrustedAccount = params.staffApproved || params.accountAgeDays > 90
  const allPassed = params.userConfirmed && aiFraudClear && authorityOrTrustedAccount

  let status: GodLockEvaluation["status"] = "CHECKING"
  if (params.fraudScore > 80) {
    status = "LOCKED"
  } else if (allPassed) {
    status = "INTACT"
  }

  return {
    triggered: true,
    status,
    approvals: {
      userConfirmed: params.userConfirmed,
      aiFraudClear,
      authorityOrTrustedAccount,
    },
    thresholdReason:
      params.amountPI > 500
        ? `Exceeds 500 Pi (${params.amountPI.toFixed(2)} π)`
        : `Exceeds 50,000 EGP (${Math.round(params.amountEGP).toLocaleString()} EGP)`,
  }
}

export function detectAmlStructuring(
  recentAmountsEGP: number[],
): { flagged: boolean; pattern: string; summary: string } {
  const nearThresholdCount = recentAmountsEGP.filter((v) => v >= 42_000 && v <= 50_000).length
  if (nearThresholdCount >= 3) {
    return {
      flagged: true,
      pattern: "structuring_smurfing",
      summary: `${nearThresholdCount} split transfers clustered just below 50,000 EGP reporting limit.`,
    }
  }
  const total24h = recentAmountsEGP.reduce((s, v) => s + v, 0)
  if (total24h > 400_000 && recentAmountsEGP.length >= 5) {
    return {
      flagged: true,
      pattern: "rapid_in_out_velocity",
      summary: `Rapid high-velocity turnover (${Math.round(total24h).toLocaleString()} EGP across ${recentAmountsEGP.length} transfers).`,
    }
  }
  return {
    flagged: false,
    pattern: "nominal",
    summary: "No structuring or smurfing anomalies detected across active window.",
  }
}
