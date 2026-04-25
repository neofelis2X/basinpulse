const SOURCES = [
  { name: "Sentinel-2 MSI", res: "10–60 m", cad: "5-day", use: "NDWI, NDVI, MNDWI, NDMI, turbidity (Nechad), Chl-a proxy (B05/B04)" },
  { name: "Sentinel-1 SAR", res: "10 m", cad: "6-day", use: "All-weather flood extent, soil-moisture proxy, cloud-penetrating coverage" },
  { name: "Copernicus ERA5 / CDS", res: "~9 km", cad: "Monthly", use: "Precipitation anomaly percentile vs. 1981–2010 climatology baseline" },
  { name: "Galileo / EGNOS", res: "Sub-metre", cad: "Continuous", use: "Certified asset geolocation for precise evalscript clipping and basin attribution" },
  { name: "Sentinel-3 OLCI", res: "300 m", cad: "1.5-day", use: "Chlorophyll-a, lake-water quality, surface temperature" },
  { name: "Sentinel-5P TROPOMI", res: "5.5 km", cad: "Daily", use: "NO₂, CH₄ — agricultural and industrial pressure overlay" },
  { name: "Landsat 8/9 OLI", res: "30 m", cad: "8–16 day", use: "Long-term continuity baseline back to 2013" },
]

export function DataSources() {
  return (
    <section id="data" className="border-b border-border/60 bg-muted/30">
      <div className="mx-auto max-w-7xl px-4 py-20 md:px-6 md:py-28">
        <div className="flex max-w-2xl flex-col gap-4">
          <span className="text-xs font-medium uppercase tracking-[0.2em] text-primary">Data sources</span>
          <h2 className="text-balance text-3xl font-semibold tracking-tight md:text-4xl">
            Open, scientific, and continuously updated.
          </h2>
          <p className="text-pretty text-base leading-relaxed text-muted-foreground">
            BasinPulse is fully transparent about every input. No black-box proprietary feeds &mdash; every byte
            comes from a programme you can audit yourself.
          </p>
        </div>

        <div className="mt-12 overflow-hidden rounded-xl border border-border bg-card">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-left text-[11px] uppercase tracking-wider text-muted-foreground">
                <th className="px-4 py-3 font-medium">Source</th>
                <th className="px-4 py-3 font-medium">Spatial</th>
                <th className="px-4 py-3 font-medium">Cadence</th>
                <th className="px-4 py-3 font-medium">Used for</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {SOURCES.map((s) => (
                <tr key={s.name} className="hover:bg-muted/40">
                  <td className="px-4 py-3 font-medium">{s.name}</td>
                  <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{s.res}</td>
                  <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{s.cad}</td>
                  <td className="px-4 py-3 text-muted-foreground">{s.use}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}
