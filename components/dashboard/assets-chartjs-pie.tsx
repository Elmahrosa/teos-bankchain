"use client"

import { useEffect, useRef } from "react"
import Chart from "chart.js/auto"

export function AssetsChartJsPie() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const chart = new Chart(canvas, {
      type: "doughnut",
      data: {
        labels: ["Foreign RWA (45%)", "Pi Staking (30%)", "Smart & Gold Vault (15%)", "Cash Pi (10%)"],
        datasets: [
          {
            data: [45, 30, 15, 10],
            backgroundColor: ["#593B8B", "#0B1A3A", "#F59E0B", "#10B981"],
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
              boxWidth: 12,
              padding: 12,
              font: { size: 11 },
            },
          },
        },
      },
    })

    return () => {
      chart.destroy()
    }
  }, [])

  return (
    <div className="h-64 w-full relative">
      <canvas ref={canvasRef} aria-label="My Assets Allocation Pie Chart" />
    </div>
  )
}
