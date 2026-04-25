"use client"

import { ChevronLeft, ChevronRight } from "lucide-react"
import { cn } from "@/lib/utils"

export function SlideNav({
  total,
  current,
  onGo,
}: {
  total: number
  current: number
  onGo: (n: number) => void
}) {
  return (
    <div className="fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-4">
      <button
        onClick={(e) => { e.stopPropagation(); onGo(current - 1) }}
        disabled={current === 0}
        className="flex h-8 w-8 items-center justify-center rounded-full text-white/40 transition hover:text-white/80 disabled:opacity-20"
        aria-label="Previous slide"
      >
        <ChevronLeft className="h-5 w-5" />
      </button>

      <div className="flex items-center gap-1.5">
        {Array.from({ length: total }).map((_, i) => (
          <button
            key={i}
            onClick={(e) => { e.stopPropagation(); onGo(i) }}
            className={cn(
              "h-2 rounded-full transition-all duration-300",
              i === current ? "w-5 bg-primary" : "w-2 bg-white/25 hover:bg-white/50",
            )}
            aria-label={`Go to slide ${i + 1}`}
          />
        ))}
      </div>

      <button
        onClick={(e) => { e.stopPropagation(); onGo(current + 1) }}
        disabled={current === total - 1}
        className="flex h-8 w-8 items-center justify-center rounded-full text-white/40 transition hover:text-white/80 disabled:opacity-20"
        aria-label="Next slide"
      >
        <ChevronRight className="h-5 w-5" />
      </button>

      <span className="font-mono text-[11px] text-white/30 tabular-nums">{current + 1}/{total}</span>
    </div>
  )
}
