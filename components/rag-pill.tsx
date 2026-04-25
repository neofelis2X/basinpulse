import { cn } from "@/lib/utils"
import type { RagStatus } from "@/lib/basins"

const STYLES: Record<RagStatus, { dot: string; text: string; bg: string; label: string }> = {
  green: {
    dot: "bg-[var(--rag-green)]",
    text: "text-[var(--rag-green)]",
    bg: "bg-[var(--rag-green)]/10 ring-[var(--rag-green)]/20",
    label: "On track",
  },
  amber: {
    dot: "bg-[var(--rag-amber)]",
    text: "text-[var(--rag-amber)]",
    bg: "bg-[var(--rag-amber)]/10 ring-[var(--rag-amber)]/25",
    label: "At risk",
  },
  red: {
    dot: "bg-[var(--rag-red)]",
    text: "text-[var(--rag-red)]",
    bg: "bg-[var(--rag-red)]/10 ring-[var(--rag-red)]/25",
    label: "Critical",
  },
}

export function RagPill({
  status,
  label,
  className,
  size = "md",
}: {
  status: RagStatus
  label?: string
  className?: string
  size?: "sm" | "md"
}) {
  const s = STYLES[status]
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-medium ring-1 ring-inset",
        size === "sm" ? "text-[11px]" : "text-xs",
        s.bg,
        s.text,
        className,
      )}
    >
      <span aria-hidden="true" className={cn("h-1.5 w-1.5 rounded-full", s.dot)} />
      {label ?? s.label}
    </span>
  )
}
