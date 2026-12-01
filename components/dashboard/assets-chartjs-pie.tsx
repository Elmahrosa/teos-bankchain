"use client"

import { useEffect, useMemo, useRef } from "react"
import Chart from "chart.js/auto"
import { useBankingStore } from "@/lib/banking-store"

export function AssetsChartJsPie() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const chartRef = useRef<Chart | null>(null)
  const state = useBankingStore()

  const breakdown = useMemo(() => {
    const rwaPi = state.rwaAssets.reduce((sum, a) => sum + a.userTokensOwned * a.pricePerTokenPi, 0)
    const stakingPi = (state.v3?.stakingPositions || [])
      .filter((s) => s.status === "active")
      .reduce((sum, s) => sum + s.amountPi, 0)
    const goldPi = (state.v3?.goldVault?.gramsOwned || 0) * (state.v3?.goldVault?.pricePerGramPi || 68)
    const smartVaultPi = (state.smartVaults || [])
      .filter((v) => v.status === "active")
      .reduce((sum, v) => sum + v.amountPi, 0)
    const vaultPi = goldPi + smartVaultPi
    const stocksPi = (state.v3?.stockHoldings || []).reduce((sum, h) => {
      const px = state.v3?.stocks?.find((st) => st.symbol === h.symbol)?.pricePi || h.avgBuyPi
      return sum + h.shares * px
    }, 0)
    const realEstatePi = (state.v3?.realEstateProperties || []).reduce(
      (sum, p) => sum + p.fractionalTokensOwned * p.fractionalTokenPi + (p.ownedFull ? p.fullPricePi : 0),
      0,
    )
    const equitiesPi = stocksPi + realEstatePi
    const cashPi = state.wallets.find((w) => w.currency === "PI")?.availableBalance ?? 0

    const total = Math.max(1, rwaPi + stakingPi + vaultPi + equitiesPi + cashPi)
    const items = [
      { label: "Foreign RWA", value: Math.round(rwaPi), color: "#593B8B" },
      { label: "Pi Staking", value: Math.round(stakingPi), color: "#0B1A3A" },
      { label: "Gold & Smart Vault", value: Math.round(vaultPi), color: "#F59E0B" },
      { label: "Stocks & Real Estate", value: Math.round(equitiesPi), color: "#0284C7" },
      { label: "Cash Pi", value: Math.round(cashPi), color: "#10B981" },
    ]

    return {
      total: Math.round(total),
      labels: items.map((item) => {
        const pct = Math.round((item.value / total) * 100)
        return `${item.label} (${pct}%)`
      }),
      values: items.map((item) => item.value),
      colors: items.map((item) => item.color),
    }
  }, [
    state.rwaAssets,
    state.v3?.stakingPositions,
    state.v3?.goldVault?.gramsOwned,
    state.v3?.goldVault?.pricePerGramPi,
    state.smartVaults,
    state.v3?.stockHoldings,
    state.v3?.stocks,
    state.v3?.realEstateProperties,
    state.wallets,
  ])

  const signature = breakdown.values.join(",")

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    if (chartRef.current) {
      chartRef.current.data.labels = breakdown.labels
      chartRef.current.data.datasets[0].data = breakdown.values
      chartRef.current.update()
      return
    }

    chartRef.current = new Chart(canvas, {
      type: "doughnut",
      data: {
        labels: breakdown.labels,
        datasets: [
          {
            data: breakdown.values,
            backgroundColor: breakdown.colors,
            borderWidth: 2,
            borderColor: "#ffffff",
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: "bottom",
            labels: {
              boxWidth: 11,
              padding: 10,
              font: { size: 11 },
            },
          },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const val = Number(ctx.raw || 0)
                const pct = Math.round((val / Math.max(1, breakdown.total)) * 100)
                return ` ${val.toLocaleString()} π (${pct}%)`
              },
            },
          },
        },
      },
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature, breakdown.total])

  useEffect(() => {
    return () => {
      chartRef.current?.destroy()
      chartRef.current = null
    }
  }, [])

  return (
    <div className="h-64 w-full relative">
      <canvas ref={canvasRef} aria-label="Dynamic Live My Assets Allocation Pie Chart" />
    </div>
  )
}
