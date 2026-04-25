import { BASINS } from "@/lib/basins"
import { BasinScoreCard } from "../shared/basin-score-card"

export function Slide05LiveDemo() {
  const donana = BASINS.find((b) => b.id === "donana")!
  const rhine = BASINS.find((b) => b.id === "rhine")!

  return (
    <div className="flex h-full flex-col justify-center gap-6 px-16 py-10">
      <div className="flex flex-col gap-2 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <span className="text-[11px] font-semibold uppercase tracking-[0.25em] text-primary">Live walkthrough</span>
        <h2 className="text-5xl font-semibold tracking-tight">
          Two EU basins. One platform. Unambiguous signal.
        </h2>
      </div>

      <div className="grid grid-cols-2 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500 delay-200 flex-1 min-h-0">
        <BasinScoreCard basin={donana} />
        <BasinScoreCard basin={rhine} />
      </div>

      <div className="animate-in fade-in duration-500 delay-400 text-center">
        <p className="font-mono text-[10px] text-muted-foreground/50">
          All scores computed from Copernicus Data Space Ecosystem via versioned evalscripts · Audit trail: STAC scene → evalscript hash → 10 m footprint → sub-score → BHS
        </p>
      </div>
    </div>
  )
}
