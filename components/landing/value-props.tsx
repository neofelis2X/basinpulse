import { Globe2, ScanSearch, FileCheck2, GitBranch } from "lucide-react"

const FEATURES = [
  {
    icon: Globe2,
    title: "Global, basin-scale by default",
    body: "Score 1,800+ HydroBASIN level-6 catchments worldwide on a single, comparable 0–100 index built from Sentinel-1, -2 and -3 observations.",
  },
  {
    icon: ScanSearch,
    title: "Pixel-level traceability",
    body: "Every score traces back to specific Sentinel scenes, evalscript versions, and a 10-metre footprint. Auditors can replay the exact computation.",
  },
  {
    icon: FileCheck2,
    title: "Disclosure-ready outputs",
    body: "Pre-formatted exports for ESRS E3 datapoints, TNFD LEAP locations, SBTN water-quantity and quality target setting, and CDP Water Security.",
  },
  {
    icon: GitBranch,
    title: "Supply-chain aware",
    body: "Roll up basin risk to your asset register, parent operator, or Tier-1 supplier list. Trigger alerts the moment a Red basin contains an exposed asset.",
  },
]

export function ValueProps() {
  return (
    <section className="border-b border-border/60">
      <div className="mx-auto max-w-7xl px-4 py-20 md:px-6 md:py-28">
        <div className="flex max-w-2xl flex-col gap-4">
          <span className="text-xs font-medium uppercase tracking-[0.2em] text-primary">
            Why BasinPulse
          </span>
          <h2 className="text-balance text-3xl font-semibold tracking-tight md:text-4xl">
            Independent, defensible water intelligence &mdash; without sending teams into the field.
          </h2>
          <p className="text-pretty text-base leading-relaxed text-muted-foreground">
            Self-reported water data from operators is patchy, late, and not auditable. Sentinel imagery is
            objective, current, and traceable to the pixel. BasinPulse is the layer that turns the second
            into board-ready intelligence.
          </p>
        </div>

        <div className="mt-12 grid gap-4 md:grid-cols-2">
          {FEATURES.map((f) => (
            <div
              key={f.title}
              className="flex flex-col gap-3 rounded-xl border border-border bg-card p-6"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary/10 text-primary">
                <f.icon className="h-5 w-5" strokeWidth={2.2} />
              </div>
              <h3 className="text-lg font-semibold tracking-tight">{f.title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{f.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
