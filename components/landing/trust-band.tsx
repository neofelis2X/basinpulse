export function TrustBand() {
  const sources = [
    { label: "Copernicus Sentinel-2", sub: "10 m optical · 5-day revisit" },
    { label: "Copernicus Sentinel-1", sub: "SAR · all-weather · 6-day" },
    { label: "Copernicus ERA5 / CDS", sub: "Precipitation reanalysis" },
    { label: "Galileo / EGNOS", sub: "Sub-metre asset positioning" },
    { label: "HydroBASINS", sub: "Basin boundary attribution" },
  ]
  return (
    <section className="border-b border-border/60 bg-muted/30">
      <div className="mx-auto flex max-w-7xl flex-col gap-5 px-4 py-10 md:px-6">
        <div className="flex flex-wrap items-center justify-center gap-3">
          <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
            Powered by EU space infrastructure
          </p>
          <span className="rounded-full border border-primary/30 bg-primary/5 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-primary">
            CASSINI Space for Water
          </span>
        </div>
        <div className="grid grid-cols-2 gap-x-8 gap-y-4 sm:grid-cols-3 md:grid-cols-5">
          {sources.map((it) => (
            <div key={it.label} className="flex flex-col items-center gap-0.5 text-center">
              <div className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary/60" />
                <div className="text-sm font-semibold tracking-tight">{it.label}</div>
              </div>
              <div className="text-[11px] text-muted-foreground">{it.sub}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
