import type { Metadata } from "next"
import { SlideDeck } from "@/components/pitch/slide-deck"

export const metadata: Metadata = {
  title: "BasinPulse — CASSINI Space for Water 2026",
  description: "Satellite-verified water intelligence for the enterprise. CASSINI Hackathon pitch deck.",
}

export default function PitchPage() {
  return (
    <div className="dark">
      <SlideDeck />
    </div>
  )
}
