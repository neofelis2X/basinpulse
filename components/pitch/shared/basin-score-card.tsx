import { RagPill } from "@/components/rag-pill"
import { SatelliteImage } from "@/components/satellite-image"
import { ScoreRing } from "./score-ring"
import { SubIndexBar } from "./sub-index-bar"
import type { Basin } from "@/lib/basins"

export function BasinScoreCard({ basin }: { basin: Basin }) {
  const borderColor =
    basin.status === "red"
      ? "border-[var(--rag-red)]/60"
      : basin.status === "amber"
        ? "border-[var(--rag-amber)]/60"
        : "border-[var(--rag-green)]/60"

  return (
    <div className={`flex flex-col rounded-xl border-2 bg-card/60 backdrop-blur overflow-hidden ${borderColor}`}>
      {/* Satellite image */}
      <SatelliteImage
        basinId={basin.id}
        layer="true"
        width={780}
        height={300}
        cloudCover={25}
        errorMode="neutral"
        alt={`${basin.name} true color`}
        aspectClassName="aspect-[16/7]"
        className="rounded-none border-0"
      />
      <div className="flex flex-col gap-4 p-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-sm font-semibold leading-tight">{basin.name}</div>
            <div className="mt-0.5 text-xs text-muted-foreground">
              {basin.countries.join(" · ")} · {basin.areaKm2.toLocaleString()} km²
            </div>
          </div>
          <RagPill status={basin.status} />
        </div>

        {/* Score ring + stats */}
        <div className="flex items-center gap-4">
          <div className="w-20 shrink-0">
            <ScoreRing score={basin.score} status={basin.status} label="BHS" size="sm" />
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
            <div>
              <div className="text-muted-foreground">Population</div>
              <div className="font-semibold">{basin.populationM}M</div>
            </div>
            <div>
              <div className="text-muted-foreground">Trend</div>
              <div className={`font-semibold ${basin.trend < 0 ? "text-[var(--rag-red)]" : "text-[var(--rag-green)]"}`}>
                {basin.trend > 0 ? "+" : ""}{basin.trend} net pts
              </div>
            </div>
          </div>
        </div>

        {/* Sub-indices */}
        <div className="flex flex-col gap-2.5">
          {basin.subIndices.slice(0, 3).map((si) => (
            <SubIndexBar
              key={si.key}
              label={si.label}
              score={si.score}
              trend={si.trend}
              sources={si.key === "quantity" ? "Sentinel-2 NDWI · NDMI · ERA5" : si.key === "quality" ? "B04 turbidity · B05/B04 Chl-a" : "NDVI riparian · seasonal trend"}
              status={si.score >= 70 ? "green" : si.score >= 55 ? "amber" : "red"}
            />
          ))}
        </div>

        {/* Signal */}
        {basin.signals[0] && (
          <div className={`rounded-lg px-3 py-2 text-xs ${
            basin.status === "red" ? "bg-[var(--rag-red)]/10 text-[var(--rag-red)]" : "bg-[var(--rag-amber)]/10 text-[var(--rag-amber)]"
          }`}>
            {basin.signals[0].summary}
          </div>
        )}
      </div>
    </div>
  )
}
