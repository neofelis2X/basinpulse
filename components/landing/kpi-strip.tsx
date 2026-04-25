const KPIS = [
  { value: "1,800+", label: "HydroBASIN catchments monitored" },
  { value: "10 m", label: "Native Sentinel-2 resolution" },
  { value: "5-day", label: "Optical revisit, all latitudes" },
  { value: "4", label: "Frameworks pre-mapped" },
]

export function KpiStrip() {
  return (
    <section className="border-b border-border/60">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-y-8 px-4 py-12 md:grid-cols-4 md:px-6">
        {KPIS.map((k) => (
          <div key={k.label} className="flex flex-col items-start gap-1 px-2 md:px-4">
            <span className="text-3xl font-semibold tracking-tight md:text-4xl">{k.value}</span>
            <span className="text-xs leading-relaxed text-muted-foreground">{k.label}</span>
          </div>
        ))}
      </div>
    </section>
  )
}
