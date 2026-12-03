"use client"

import { useEffect, useMemo } from "react"
import { generateQrMatrix } from "@/lib/qr-svg"

export function QrSvg({
  value,
  size = 136,
  className = "",
}: {
  value: string
  size?: number
  className?: string
}) {
  const matrix = useMemo(() => generateQrMatrix(value, 21), [value])

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${matrix.size} ${matrix.size}`}
      className={`rounded-lg bg-white p-2 border border-border shrink-0 ${className}`}
      role="img"
      aria-label={`QR Code for ${value}`}
    >
      <rect width={matrix.size} height={matrix.size} fill="#ffffff" />
      {matrix.cells.map((row, r) =>
        row.map((filled, c) =>
          filled ? <rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} fill="#1f1137" /> : null,
        ),
      )}
    </svg>
  )
}

const CONFETTI_COLORS = ["var(--chart-1)", "#F59E0B", "#10B981", "#3B82F6", "#EC4899", "#FBBF24"]

export function ConfettiCelebration({
  active,
  onComplete,
}: {
  active: boolean
  onComplete?: () => void
}) {
  useEffect(() => {
    if (!active) return
    const timer = setTimeout(() => {
      onComplete?.()
    }, 2600)
    return () => clearTimeout(timer)
  }, [active, onComplete])

  if (!active) return null

  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden" aria-hidden="true">
      {Array.from({ length: 36 }).map((_, idx) => {
        const left = `${(idx * 2.85) % 100}%`
        const delay = `${(idx % 9) * 0.08}s`
        const duration = `${1.7 + (idx % 5) * 0.22}s`
        const color = CONFETTI_COLORS[idx % CONFETTI_COLORS.length]
        const size = idx % 2 === 0 ? 10 : 7
        return (
          <span
            key={idx}
            style={{
              left,
              top: "-16px",
              width: `${size}px`,
              height: `${size * 1.4}px`,
              backgroundColor: color,
              animationDelay: delay,
              animationDuration: duration,
            }}
            className="absolute rounded-sm animate-[teosConfettiFall_2s_ease-in_forwards]"
          />
        )
      })}
    </div>
  )
}
