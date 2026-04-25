export function TrustBand() {
  const items = [
    { label: "ESA Copernicus", sub: "Sentinel programme" },
    { label: "USGS Landsat", sub: "Reference imagery" },
    { label: "GEOGloWS", sub: "Hydrology" },
    { label: "WRI Aqueduct", sub: "Risk overlay" },
    { label: "OpenStreetMap", sub: "Asset geometry" },
  ]
  return (
    <section className="border-b border-border/60 bg-muted/30">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 md:px-6">
        <p className="text-center text-xs uppercase tracking-[0.2em] text-muted-foreground">
          Built on independent, scientific-grade open data
        </p>
        <div className="grid grid-cols-2 gap-x-8 gap-y-4 sm:grid-cols-3 md:grid-cols-5">
          {items.map((it) => (
            <div key={it.label} className="flex flex-col items-center gap-0.5">
              <div className="text-sm font-semibold tracking-tight">{it.label}</div>
              <div className="text-[11px] text-muted-foreground">{it.sub}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
