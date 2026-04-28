import type { SubIndex } from "@/lib/basins"
import { scoreToStatus } from "@/lib/basins"
import { RagPill } from "@/components/rag-pill"
import { ArrowDown, ArrowUp, Minus, Satellite } from "lucide-react"

const SATELLITE_SOURCES: Partial<Record<SubIndex["key"], string>> = {
  quantity: "Sentinel-2 NDWI · Sentinel-2 NDMI · ERA5 precipitation",
  quality:  "Sentinel-2 B04 turbidity · B05/B04 Chl-a proxy · NDWI−MNDWI clarity",
  habitat:  "Sentinel-2 NDVI riparian · land cover change · deforestation proxy",
}

export function SubIndicesGrid({ items }: { items: SubIndex[] }) {
  return (
    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
      {items.map((s) => {
        const status = scoreToStatus(s.score)
        return (
          <div key={s.key} className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-col gap-1">
                  <div className="text-[11px] uppercase tracking-wider text-muted-foreground">
                    {s.label}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {SATELLITE_SOURCES[s.key] && (
                      <span
                        title={`Data sources: ${SATELLITE_SOURCES[s.key]}`}
                        className="inline-flex items-center gap-0.5 rounded bg-primary/10 px-1 py-0.5 text-[9px] font-medium text-primary normal-case tracking-normal cursor-default"
                      >
                        <Satellite className="h-2.5 w-2.5" />
                        EO
                      </span>
                    )}
                  </div>
                </div>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="text-3xl font-semibold tracking-tight tabular-nums">{s.score}</span>
                  <Trend value={s.trend} />
                </div>
              </div>
              <RagPill status={status} size="sm" />
            </div>
            {/* Track */}
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${Math.max(0, Math.min(100, s.score))}%`,
                  background:
                    status === "green"
                      ? "var(--rag-green)"
                      : status === "amber"
                        ? "var(--rag-amber)"
                        : "var(--rag-red)",
                }}
              />
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">{s.description}</p>
          </div>
        )
      })}
    </div>
  )
}

function Trend({ value }: { value: number }) {
  if (value === 0) {
    return (
      <span className="inline-flex items-center text-xs text-muted-foreground">
        <Minus className="h-3 w-3" />
        flat
      </span>
    )
  }
  const positive = value > 0
  const Icon = positive ? ArrowUp : ArrowDown
  return (
    <span
      title="Sub-index score change (pts). Live: recent vs early satellite windows; baseline-only: quantity/quality often flat, habitat trend may use seasonal NDVI Δ × 50."
      className={
        "inline-flex items-center gap-0.5 text-xs font-medium " +
        (positive ? "text-[var(--rag-green)]" : "text-[var(--rag-red)]")
      }
    >
      <Icon className="h-3 w-3" />
      {positive ? "+" : ""}
      {value}
    </span>
  )
}
