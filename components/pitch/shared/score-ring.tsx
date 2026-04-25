"use client"

import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"
import type { RagStatus } from "@/lib/basins"

const SIZE_MAP = {
  sm: { r: 32, cx: 40, cy: 40, vb: "0 0 80 80", sw: 6, text: "text-xl" },
  md: { r: 44, cx: 52, cy: 52, vb: "0 0 104 104", sw: 7, text: "text-2xl" },
  lg: { r: 60, cx: 72, cy: 72, vb: "0 0 144 144", sw: 8, text: "text-4xl" },
  xl: { r: 80, cx: 96, cy: 96, vb: "0 0 192 192", sw: 10, text: "text-5xl" },
}

const RAG_COLOR: Record<RagStatus, string> = {
  green: "var(--rag-green)",
  amber: "var(--rag-amber)",
  red: "var(--rag-red)",
}

export function ScoreRing({
  score,
  status,
  label,
  size = "md",
}: {
  score: number
  status: RagStatus
  label: string
  size?: keyof typeof SIZE_MAP
}) {
  const [mounted, setMounted] = useState(false)
  const { r, cx, cy, vb, sw, text } = SIZE_MAP[size]
  const circ = 2 * Math.PI * r
  const target = circ * (1 - score / 100)

  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 80)
    return () => clearTimeout(t)
  }, [score])

  return (
    <div className="flex flex-col items-center gap-2">
      <svg viewBox={vb} className="w-full h-full" style={{ maxWidth: cx * 2 }}>
        {/* Track */}
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth={sw}
          className="text-border/40"
        />
        {/* Arc */}
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill="none"
          stroke={RAG_COLOR[status]}
          strokeWidth={sw}
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={mounted ? target : circ}
          transform={`rotate(-90 ${cx} ${cy})`}
          style={{ transition: "stroke-dashoffset 1.2s cubic-bezier(0.34,1.56,0.64,1)" }}
        />
        {/* Score number */}
        <text
          x={cx}
          y={cy}
          textAnchor="middle"
          dominantBaseline="central"
          fill={RAG_COLOR[status]}
          fontSize={cx * 0.38}
          fontWeight="600"
          fontFamily="inherit"
        >
          {score}
        </text>
      </svg>
      <span className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">{label}</span>
    </div>
  )
}
