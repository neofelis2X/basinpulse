const TECH = [
  {
    name: "Copernicus Sentinel-2",
    role: "Water & vegetation indices",
    detail: "NDWI, NDVI, Chl-a proxy, turbidity — 10 m resolution, 5-day revisit. Primary source for all three sub-scores.",
    badge: "Optical · 10 m",
    highlight: false,
  },
  {
    name: "Copernicus Sentinel-1 SAR",
    role: "All-weather soil moisture",
    detail: "Cloud-penetrating radar monitors during rain events — exactly when water risk peaks. Feeds the Quantity sub-score.",
    badge: "SAR · 6-day",
    highlight: false,
  },
  {
    name: "Copernicus ERA5 / CDS",
    role: "Precipitation reanalysis",
    detail: "Monthly precipitation percentiles vs. 1981–2010 climatology baseline. Drought and flood context for every basin.",
    badge: "ERA5 · global",
    highlight: false,
  },
  {
    name: "Galileo / EGNOS",
    role: "Precise asset positioning",
    detail: "Sub-metre certified coordinates for farms and facilities. The difference between an asset in a protected zone and one outside it.",
    badge: "< 1 m accuracy",
    highlight: true,
  },
]

const EU_GOALS = [
  { ref: "WFD 2000/60/EC", text: "Good ecological status by 2027" },
  { ref: "EU Bio Strategy", text: "Restore 30% of degraded ecosystems by 2030" },
  { ref: "EU NRL 2024", text: "Legally binding river & wetland restoration targets" },
  { ref: "CSRD / CSDDD", text: "Corporate water due diligence as a material risk" },
]

export function Slide03EuSpace() {
  return (
    <div className="flex h-full flex-col justify-center gap-8 px-16 py-10">
      <div className="flex flex-col gap-3 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <span className="text-[11px] font-semibold uppercase tracking-[0.25em] text-primary">
          EU Space Programme · Challenge 3
        </span>
        <h2 className="text-5xl font-semibold tracking-tight leading-tight">
          100% EU space data — open, scientific, continuously updated.
        </h2>
        <p className="text-base text-muted-foreground max-w-2xl">
          No proprietary black-box data. No vendor lock-in. The same infrastructure the EU uses to monitor its own water policy goals.
        </p>
      </div>

      {/* Tech cards */}
      <div className="grid grid-cols-4 gap-4 animate-in fade-in slide-in-from-bottom-4 duration-500 delay-150">
        {TECH.map((t) => (
          <div
            key={t.name}
            className={`flex flex-col gap-3 rounded-xl border p-4 ${
              t.highlight
                ? "border-yellow-500/50 bg-yellow-500/8"
                : "border-border bg-card/50"
            }`}
          >
            <div className="flex items-start justify-between">
              <span className={`h-2 w-2 mt-1 rounded-full shrink-0 ${t.highlight ? "bg-yellow-400" : "bg-primary"}`} />
              <span className={`rounded-full border px-2 py-0.5 font-mono text-[10px] ${
                t.highlight ? "border-yellow-500/40 text-yellow-300/70" : "border-border text-muted-foreground"
              }`}>
                {t.badge}
              </span>
            </div>
            <div>
              <div className={`text-sm font-semibold leading-tight ${t.highlight ? "text-yellow-200" : ""}`}>{t.name}</div>
              <div className={`mt-0.5 text-xs font-medium ${t.highlight ? "text-yellow-400" : "text-primary"}`}>{t.role}</div>
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">{t.detail}</p>
          </div>
        ))}
      </div>

      {/* EU goals strip */}
      <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 delay-300 rounded-xl border border-border bg-muted/20 overflow-hidden">
        <div className="border-b border-border/60 px-4 py-2.5">
          <span className="text-[10px] font-medium uppercase tracking-[0.15em] text-muted-foreground">
            EU policy goals BasinPulse helps companies address
          </span>
        </div>
        <div className="grid grid-cols-2 divide-x divide-y divide-border/40">
          {EU_GOALS.map((g) => (
            <div key={g.ref} className="flex items-center gap-3 px-4 py-3">
              <span className="shrink-0 rounded border border-primary/30 bg-primary/8 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-primary">
                {g.ref}
              </span>
              <span className="text-sm text-muted-foreground">{g.text}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
