"use client"

import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"
import type { RagStatus } from "@/lib/basins"

const RAG_BG: Record<RagStatus, string> = {
  green: "bg-[var(--rag-green)]",
  amber: "bg-[var(--rag-amber)]",
  red: "bg-[var(--rag-red)]",
}
const RAG_TEXT: Record<RagStatus, string> = {
  green: "text-[var(--rag-green)]",
  amber: "text-[var(--rag-amber)]",
  red: "text-[var(--rag-red)]",
}

export function SubIndexBar({
  label,
  score,
  trend,
  sources,
  status,
}: {
  label: string
  score: number
  trend: number
  sources: string
  status: RagStatus
}) {
  const [mounted, setMounted] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 120)
    return () => clearTimeout(t)
  }, [score])

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium">{label}</span>
        <div className="flex items-center gap-2">
          <span className={cn("text-xs", trend < 0 ? "text-[var(--rag-red)]" : "text-[var(--rag-green)]")}>
            {trend > 0 ? "+" : ""}{trend}
          </span>
          <span className={cn("text-sm font-semibold tabular-nums", RAG_TEXT[status])}>{score}</span>
        </div>
      </div>
      <div className="h-1.5 w-full rounded-full bg-border/30 overflow-hidden">
        <div
          className={cn("h-full rounded-full transition-all duration-1000", RAG_BG[status])}
          style={{ width: mounted ? `${score}%` : "0%" }}
        />
      </div>
      <span className="font-mono text-[10px] text-muted-foreground/70">{sources}</span>
    </div>
  )
}
