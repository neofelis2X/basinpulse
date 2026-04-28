import { SubIndexBar } from "../shared/sub-index-bar"
import { ScoreRing } from "../shared/score-ring"

const SUB_INDICES = [
  { label: "Water Quantity", score: 29, trend: -10, sources: "Sentinel-2 NDWI · NDMI · ERA5 precipitation", status: "red" as const },
  { label: "Water Quality", score: 44, trend: -5, sources: "B04 turbidity · B05/B04 Chl-a proxy · MNDWI clarity", status: "red" as const },
  { label: "Riparian Habitat", score: 42, trend: -8, sources: "NDVI riparian mean · seasonal NDVI trend · bare-fraction proxy", status: "red" as const },
]

export function Slide04BhsSolution() {
  return (
    <div className="flex h-full flex-col justify-center gap-8 px-16 py-10">
      <div className="flex flex-col gap-3 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <span className="text-[11px] font-semibold uppercase tracking-[0.25em] text-primary">
          The Solution · Challenge 1
        </span>
        <h2 className="text-5xl font-semibold tracking-tight leading-tight">
          Basin Health Score — a single, auditable 0–100 index from space.
        </h2>
      </div>

      <div className="grid grid-cols-2 gap-10 animate-in fade-in slide-in-from-bottom-4 duration-500 delay-150">
        {/* Left: formula + ring */}
        <div className="flex flex-col gap-6">
          <div className="rounded-xl border border-border bg-card/50 p-6">
            <div className="text-xs font-medium uppercase tracking-[0.15em] text-muted-foreground mb-4">
              BHS Formula — Hackathon mode
            </div>
            <div className="flex flex-col gap-3">
              {[
                { label: "Quantity", weight: "× 0.45", color: "text-[var(--rag-amber)]" },
                { label: "Habitat", weight: "× 0.35", color: "text-[var(--rag-green)]" },
                { label: "Quality", weight: "× 0.20", color: "text-primary" },
              ].map((f, i) => (
                <div key={f.label} className="flex items-center gap-2">
                  {i > 0 && <span className="text-muted-foreground text-lg">+</span>}
                  {i === 0 && <span className="text-muted-foreground text-lg opacity-0">+</span>}
                  <span className={`text-xl font-semibold ${f.color}`}>{f.label}</span>
                  <span className="text-lg text-muted-foreground">{f.weight}</span>
                </div>
              ))}
              <div className="mt-2 border-t border-border pt-2 flex items-center gap-2">
                <span className="text-muted-foreground font-mono text-sm">=</span>
                <span className="text-xl font-semibold text-foreground">Basin Health Score</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <div className="text-xs font-medium uppercase tracking-[0.15em] text-muted-foreground">Audit trail</div>
            <div className="flex flex-wrap items-center gap-1 font-mono text-[11px]">
              {["STAC scene", "evalscript", "10 m footprint", "sub-score", "BHS"].map((step, i) => (
                <span key={step} className="flex items-center gap-1">
                  {i > 0 && <span className="text-muted-foreground/50">→</span>}
                  <span className="rounded border border-border bg-muted/30 px-2 py-0.5">{step}</span>
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Doñana sub-indices + score ring */}
        <div className="flex flex-col gap-5">
          <div className="flex items-center gap-4">
            <div className="w-20 shrink-0">
              <ScoreRing score={38} status="red" label="Doñana BHS" size="md" />
            </div>
            <div>
              <div className="text-sm font-medium">Doñana / Huelva Basin · Live data</div>
              <div className="text-xs text-muted-foreground mt-0.5">Southern Spain · UNESCO World Heritage · Critical status</div>
            </div>
          </div>
          <div className="flex flex-col gap-4">
            {SUB_INDICES.map((si) => (
              <SubIndexBar key={si.label} {...si} />
            ))}
          </div>
          <div className="rounded-lg bg-[var(--rag-red)]/10 border border-[var(--rag-red)]/30 px-4 py-3 text-xs text-[var(--rag-red)]">
            All three sub-scores red — aquifer overabstraction is collapsing every indicator simultaneously.
          </div>
        </div>
      </div>
    </div>
  )
}
