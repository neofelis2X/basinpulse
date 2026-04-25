const STATS = [
  { value: "73%", label: "of corporate water disclosures rely solely on self-reported operator data" },
  { value: "0 m", label: "satellite resolution used in the average ESG water risk assessment today" },
  { value: "2027", label: "WFD deadline — EU member states must achieve good ecological status" },
]

export function Slide02Problem() {
  return (
    <div className="flex h-full flex-col justify-center gap-12 px-16 py-12">
      <div className="flex flex-col gap-3 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <span className="text-[11px] font-semibold uppercase tracking-[0.25em] text-primary">
          The Problem
        </span>
        <h2 className="text-5xl font-semibold tracking-tight leading-tight max-w-3xl">
          Water risk is invisible — self-reported, unverifiable, no satellite truth.
        </h2>
      </div>

      <div className="grid grid-cols-3 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500 delay-150">
        {STATS.map((s) => (
          <div key={s.value} className="flex flex-col gap-2 rounded-xl border border-border bg-card/50 p-6">
            <div className="text-5xl font-semibold tabular-nums text-[var(--rag-red)]">{s.value}</div>
            <p className="text-sm leading-relaxed text-muted-foreground">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Evidence chain */}
      <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 delay-300 rounded-xl border border-border bg-card/30 p-6">
        <div className="text-xs font-medium uppercase tracking-[0.15em] text-muted-foreground mb-4">
          The evidence gap
        </div>
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--rag-red)]/20 text-[var(--rag-red)] text-sm font-bold">✗</span>
            <div className="flex items-center gap-2 font-mono text-sm text-muted-foreground">
              <span className="rounded border border-border px-2 py-0.5">Operator self-reports</span>
              <span>──▶</span>
              <span className="rounded border border-border px-2 py-0.5">Annual ESG disclosure</span>
            </div>
            <span className="ml-auto text-xs text-muted-foreground/60">Today</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--rag-green)]/20 text-[var(--rag-green)] text-sm font-bold">✓</span>
            <div className="flex items-center gap-2 font-mono text-sm">
              <span className="rounded border border-primary/40 bg-primary/10 px-2 py-0.5 text-primary">Sentinel-2 pixel</span>
              <span className="text-muted-foreground">──▶</span>
              <span className="rounded border border-primary/40 bg-primary/10 px-2 py-0.5 text-primary">Basin Health Score</span>
              <span className="text-muted-foreground">──▶</span>
              <span className="rounded border border-[var(--rag-green)]/40 bg-[var(--rag-green)]/10 px-2 py-0.5 text-[var(--rag-green)]">Audit-grade report</span>
            </div>
            <span className="ml-auto text-xs text-primary font-semibold">BasinPulse</span>
          </div>
        </div>
        <div className="mt-4 rounded-lg bg-[var(--rag-red)]/10 px-4 py-2.5 text-sm text-muted-foreground border-l-2 border-[var(--rag-red)]">
          "Aquifer overabstraction in Doñana went undetected in corporate disclosures for years. Sentinel-2 caught the 62% marsh surface loss."
        </div>
      </div>
    </div>
  )
}
