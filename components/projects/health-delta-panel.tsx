import type { StewardshipProject } from "@/lib/basins"
import { scoreToStatus } from "@/lib/basins"

function clamp(n: number) {
  return Math.max(0, Math.min(100, n))
}

function ScoreBar({ score, color }: { score: number; color: string }) {
  return (
    <div className="relative h-3 w-full overflow-hidden rounded-full bg-muted">
      <div className="h-full rounded-full transition-all" style={{ width: `${clamp(score)}%`, background: color }} />
    </div>
  )
}

function barColor(status: ReturnType<typeof scoreToStatus>) {
  if (status === "green") return "var(--rag-green)"
  if (status === "amber") return "var(--rag-amber)"
  return "var(--rag-red)"
}

/** Tiny inline status dot — single line, never wraps */
function StatusDot({ score }: { score: number }) {
  const s = scoreToStatus(score)
  const color = barColor(s)
  const label = s === "green" ? "Good" : s === "amber" ? "Risk" : "Low"
  return (
    <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-[10px] font-medium" style={{ color }}>
      <span className="block h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: color }} />
      {label}
    </span>
  )
}

type Dim = {
  label: string
  baselineKey: keyof StewardshipProject["baselineScores"]
  deltaKey: keyof StewardshipProject["healthDelta"]
}

const DIMS: Dim[] = [
  { label: "Water Quantity",   baselineKey: "quantity", deltaKey: "quantity" },
  { label: "Water Quality",    baselineKey: "quality",  deltaKey: "quality" },
  { label: "Riparian Habitat", baselineKey: "habitat",  deltaKey: "habitat" },
]

export function HealthDeltaPanel({ project }: { project: StewardshipProject }) {
  return (
    <div className="flex flex-col gap-5">
      {DIMS.map(({ label, baselineKey, deltaKey }) => {
        const before = project.baselineScores[baselineKey]
        const delta = project.healthDelta[deltaKey] as number
        const after = clamp(before + delta)
        const beforeColor = barColor(scoreToStatus(before))
        const afterColor = barColor(scoreToStatus(after))

        return (
          <div key={baselineKey} className="flex flex-col gap-2">
            {/* Header row */}
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold">{label}</span>
              {delta > 0 ? (
                <span className="shrink-0 rounded-full bg-[var(--rag-green)]/10 px-2 py-0.5 text-[11px] font-semibold text-[var(--rag-green)] ring-1 ring-inset ring-[var(--rag-green)]/20 whitespace-nowrap">
                  +{delta} pts
                </span>
              ) : (
                <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground ring-1 ring-inset ring-border whitespace-nowrap">
                  No signal
                </span>
              )}
            </div>

            {/* Bar rows */}
            <div className="flex flex-col gap-1.5">
              {/* Before */}
              <div className="grid items-center gap-2" style={{ gridTemplateColumns: "3.5rem 1fr 3rem 3rem" }}>
                <span className="text-[10px] text-muted-foreground">Before</span>
                <ScoreBar score={before} color={beforeColor} />
                <span className="text-right tabular-nums text-xs font-medium">{before}</span>
                <StatusDot score={before} />
              </div>

              {/* After */}
              {delta > 0 && (
                <div className="grid items-center gap-2" style={{ gridTemplateColumns: "3.5rem 1fr 3rem 3rem" }}>
                  <span className="text-[10px] text-muted-foreground">After</span>
                  <div className="relative">
                    <ScoreBar score={after} color={afterColor} />
                    <div
                      className="absolute top-0 h-full rounded-r-full opacity-25"
                      style={{ left: `${clamp(before)}%`, width: `${clamp(delta)}%`, background: "var(--rag-green)" }}
                    />
                  </div>
                  <span className="text-right tabular-nums text-xs font-semibold text-[var(--rag-green)]">{after}</span>
                  <StatusDot score={after} />
                </div>
              )}
            </div>
          </div>
        )
      })}

      {/* Composite summary */}
      <div className="rounded-lg border border-border bg-muted/30 p-3">
        <div className="flex items-center justify-between gap-4">
          <span className="text-xs text-muted-foreground">Composite BHS contribution</span>
          <span className="shrink-0 text-sm font-semibold text-[var(--rag-green)]">
            {project.healthDelta.overall > 0 ? `+${project.healthDelta.overall} pts` : "No measurable effect"}
          </span>
        </div>
        <p className="mt-1 text-[10px] text-muted-foreground">
          Weighted: Quantity × 0.45 + Quality × 0.20 + Habitat × 0.35
        </p>
      </div>
    </div>
  )
}
