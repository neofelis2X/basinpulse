"use client"

import { useEffect, useRef, useState, useCallback } from "react"
import { useRouter } from "next/navigation"
import { cn } from "@/lib/utils"
import { SlideNav } from "./slide-nav"
import { Slide01Title } from "./slides/01-title"
import { Slide02Problem } from "./slides/02-problem"
import { Slide03EuSpace } from "./slides/03-eu-space"
import { Slide04BhsSolution } from "./slides/04-bhs-solution"
import { Slide05LiveDemo } from "./slides/05-live-demo"
import { Slide06Regulatory } from "./slides/06-regulatory"
import { Slide07WhyWins } from "./slides/07-why-wins"
import { Slide08Cta } from "./slides/08-cta"

const SLIDES = [
  Slide01Title,
  Slide02Problem,
  Slide03EuSpace,
  Slide04BhsSolution,
  Slide05LiveDemo,
  Slide06Regulatory,
  Slide07WhyWins,
  Slide08Cta,
]

export function SlideDeck() {
  const router = useRouter()
  const [current, setCurrent] = useState(0)
  const [direction, setDirection] = useState<"forward" | "back">("forward")
  const touchStart = useRef<number>(0)

  const go = useCallback((n: number) => {
    const clamped = Math.max(0, Math.min(SLIDES.length - 1, n))
    if (clamped === current) return
    setDirection(clamped > current ? "forward" : "back")
    setCurrent(clamped)
  }, [current])

  const next = useCallback(() => go(current + 1), [go, current])
  const prev = useCallback(() => go(current - 1), [go, current])

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === " ") { e.preventDefault(); next() }
      else if (e.key === "ArrowLeft") { e.preventDefault(); prev() }
      else if (e.key === "Escape") { router.push("/") }
      else {
        const n = parseInt(e.key)
        if (n >= 1 && n <= SLIDES.length) go(n - 1)
      }
    }
    window.addEventListener("keydown", handler)
    return () => window.removeEventListener("keydown", handler)
  }, [next, prev, go, router])

  const CurrentSlide = SLIDES[current]

  return (
    <div
      className="relative h-screen w-full overflow-hidden bg-[oklch(0.13_0.015_252)] cursor-pointer select-none"
      onClick={next}
      onTouchStart={(e) => { touchStart.current = e.touches[0].clientX }}
      onTouchEnd={(e) => {
        const delta = touchStart.current - e.changedTouches[0].clientX
        if (Math.abs(delta) > 50) delta > 0 ? next() : prev()
      }}
    >
      <div
        key={`slide-${current}`}
        className={cn(
          "h-full w-full animate-in duration-400 ease-out",
          direction === "forward"
            ? "fade-in-80 slide-in-from-right-16"
            : "fade-in-80 slide-in-from-left-16",
        )}
      >
        <CurrentSlide />
      </div>

      <SlideNav total={SLIDES.length} current={current} onGo={go} />
    </div>
  )
}
