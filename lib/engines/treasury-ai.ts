// AI Treasury Autopilot (treasury_ai)
// Monitors currency pools every 60s:
// - If EGP < 20% of total reserve -> auto-swap USD/SAR/PI to EGP
// - If PI > 40% of total reserve -> auto-diversify PI into EGP/USD

import type { Currency, Wallet } from "@/lib/wallet"

export interface TreasuryPoolSnapshot {
  totalEgpEquivalent: number
  shares: Record<Currency, number> // percentage 0..100
  egpValues: Record<Currency, number>
  healthScore: number
  recommendation: string
  suggestedSwap: {
    fromCurrency: Currency
    toCurrency: Currency
    amount: number
    reason: string
  } | null
}

const DEFAULT_EGP_RATE: Record<Currency, number> = {
  EGP: 1,
  USD: 30.9,
  SAR: 8.23,
  PI: 1545,
}

export function analyzeTreasuryPools(
  wallets: Wallet[],
  fxOverrides: Record<string, number> = {},
): TreasuryPoolSnapshot {
  const rateToEGP = (c: Currency) =>
    c === "EGP" ? 1 : fxOverrides[`${c}/EGP`] || DEFAULT_EGP_RATE[c] || 1

  const egpValues: Record<Currency, number> = { EGP: 0, USD: 0, SAR: 0, PI: 0 }
  for (const w of wallets) {
    egpValues[w.currency] = (egpValues[w.currency] || 0) + w.balance * rateToEGP(w.currency)
  }

  const totalEgpEquivalent = Math.max(
    1,
    egpValues.EGP + egpValues.USD + egpValues.SAR + egpValues.PI,
  )

  const shares: Record<Currency, number> = {
    EGP: Number(((egpValues.EGP / totalEgpEquivalent) * 100).toFixed(2)),
    USD: Number(((egpValues.USD / totalEgpEquivalent) * 100).toFixed(2)),
    SAR: Number(((egpValues.SAR / totalEgpEquivalent) * 100).toFixed(2)),
    PI: Number(((egpValues.PI / totalEgpEquivalent) * 100).toFixed(2)),
  }

  let healthScore = 94
  let suggestedSwap: TreasuryPoolSnapshot["suggestedSwap"] = null
  let recommendation = "Liquidity reserves balanced across EGP, USD, SAR, and Pi pools."

  if (shares.EGP < 20) {
    healthScore -= Math.round((20 - shares.EGP) * 1.8)
    const sourceCurrency: Currency = shares.USD >= shares.PI ? "USD" : "PI"
    const deficitEgp = totalEgpEquivalent * 0.25 - egpValues.EGP
    const amount = Number((deficitEgp / rateToEGP(sourceCurrency)).toFixed(2))
    suggestedSwap = {
      fromCurrency: sourceCurrency,
      toCurrency: "EGP",
      amount: Math.max(1, amount),
      reason: `EGP pool dropped to ${shares.EGP}% (<20% threshold). Auto-rebalancing to Egyptian Pound.`,
    }
    recommendation = `Swap ${suggestedSwap.amount.toLocaleString()} ${sourceCurrency} to EGP now to restore >=25% local liquidity.`
  } else if (shares.PI > 40) {
    healthScore -= Math.round((shares.PI - 40) * 1.3)
    const excessEgp = egpValues.PI - totalEgpEquivalent * 0.35
    const piAmount = Number((excessEgp / rateToEGP("PI")).toFixed(2))
    suggestedSwap = {
      fromCurrency: "PI",
      toCurrency: "USD",
      amount: Math.max(1, piAmount),
      reason: `Pi pool exposure reached ${shares.PI}% (>40% cap). Diversifying into USD reserve.`,
    }
    recommendation = `Swap ${suggestedSwap.amount.toLocaleString()} PI to USD now to reduce volatility exposure.`
  }

  return {
    totalEgpEquivalent: Number(totalEgpEquivalent.toFixed(2)),
    shares,
    egpValues,
    healthScore: Math.max(40, Math.min(99, healthScore)),
    recommendation,
    suggestedSwap,
  }
}
