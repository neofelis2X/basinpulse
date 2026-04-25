const FRAMEWORKS = [
  {
    ref: "CSRD",
    title: "ESRS E3 — Water & marine resources",
    detail: "E3-4 metrics, water-stress site flags, withdrawal intensity per revenue. Every datapoint traces to a specific STAC scene.",
    note: "First CSRD reporting wave: FY2025. BHS maps to E3-1 through E3-5.",
    urgency: "CSRD FY2025",
  },
  {
    ref: "CSDDD",
    title: "Article 8 — Value-chain water risk",
    detail: "Continuous satellite monitoring satisfies the periodic re-assessment duty under Article 8.",
    note: "Doñana-exposed berry retailers: $340M asset exposure in the Huelva Sourcing Region.",
    urgency: "CSDDD 2027",
  },
  {
    ref: "WFD 2027",
    title: "Water Framework Directive",
    detail: "Good ecological status by 2027. Rhine trending –3 pts/yr. Doñana at –7 pts/yr.",
    note: "Satellite truth today, not in 2027 — when enforcement begins.",
    urgency: "WFD 2027",
  },
  {
    ref: "TNFD / SBTN",
    title: "LEAP sensitive-location screening",
    detail: "Dependency mapping, basin prioritisation, and nature-related disclosure inputs for TNFD LEAP and SBTN Steps 2–4.",
    note: "Pre-formatted output — no manual translation between data and framework.",
    urgency: "TNFD 2026",
  },
]

export function Slide06Regulatory() {
  return (
    <div className="flex h-full flex-col justify-center gap-8 px-16 py-10">
      <div className="flex flex-col gap-3 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <span className="text-[11px] font-semibold uppercase tracking-[0.25em] text-primary">
          Regulatory Alignment
        </span>
        <h2 className="text-5xl font-semibold tracking-tight leading-tight">
          One satellite platform. Four disclosure frameworks. Every deadline covered.
        </h2>
      </div>

      <div className="grid grid-cols-2 gap-4 animate-in fade-in slide-in-from-bottom-4 duration-500 delay-150">
        {FRAMEWORKS.map((f) => (
          <div key={f.ref} className="flex flex-col gap-3 rounded-xl border border-border bg-card/50 p-5">
            <div className="flex items-start gap-3">
              <span className="shrink-0 rounded border border-primary/30 bg-primary/10 px-2 py-0.5 font-mono text-[11px] font-bold text-primary">
                {f.ref}
              </span>
              <div className="text-sm font-semibold leading-tight">{f.title}</div>
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">{f.detail}</p>
            <div className="rounded-md bg-muted/40 px-3 py-2 text-xs text-muted-foreground border-l-2 border-primary/30">
              {f.note}
            </div>
          </div>
        ))}
      </div>

      {/* Urgency strip */}
      <div className="animate-in fade-in duration-500 delay-300 flex items-center gap-3">
        <span className="text-[10px] uppercase tracking-[0.15em] text-muted-foreground">Upcoming deadlines:</span>
        {["CSRD FY2025", "WFD 2027", "EU Biodiversity 2030"].map((d) => (
          <span key={d} className="rounded-full border border-primary/30 bg-primary/8 px-3 py-1 text-xs font-semibold text-primary">
            {d} →
          </span>
        ))}
      </div>
    </div>
  )
}
