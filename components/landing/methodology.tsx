import { Layers, Cpu, Workflow, FileSearch } from "lucide-react"

const STEPS = [
  {
    icon: Layers,
    step: "01",
    title: "Ingest",
    body: "Sentinel-2 multispectral and Sentinel-1 SAR ingested via CDSE STAC. ERA5 precipitation reanalysis from the Copernicus Climate Data Store. Asset coordinates certified via Galileo / EGNOS for sub-metre basin attribution.",
  },
  {
    icon: Cpu,
    step: "02",
    title: "Compute",
    body: "Versioned evalscripts derive NDWI, MNDWI, NDVI, NDMI, turbidity (Nechad B04), and Chl-a proxy (B05/B04 red-edge ratio) at native 10–60 m resolution. ERA5 precipitation is converted to a percentile vs. the 1981–2010 climatology baseline.",
  },
  {
    icon: Workflow,
    step: "03",
    title: "Score",
    body: "Three satellite-derived sub-scores — Quantity (NDWI + soil moisture + precipitation), Quality (turbidity + Chl-a + spectral clarity), Habitat (riparian NDVI + land-cover change + deforestation) — are weighted and rolled up into a 0–100 Basin Health Score with a Red / Amber / Green status.",
  },
  {
    icon: FileSearch,
    step: "04",
    title: "Disclose",
    body: "Outputs render as ESRS E3 datapoints, TNFD LEAP evidence, SBTN freshwater target inputs, and CDP responses — every figure links back to its source scenes, evalscript hashes, and Galileo-certified asset coordinates.",
  },
]

export function Methodology() {
  return (
    <section id="methodology" className="border-b border-border/60">
      <div className="mx-auto max-w-7xl px-4 py-20 md:px-6 md:py-28">
        <div className="flex max-w-2xl flex-col gap-4">
          <span className="text-xs font-medium uppercase tracking-[0.2em] text-primary">Methodology</span>
          <h2 className="text-balance text-3xl font-semibold tracking-tight md:text-4xl">
            From raw photons to a defensible Basin Health Score.
          </h2>
          <p className="text-pretty text-base leading-relaxed text-muted-foreground">
            A single transparent pipeline. Open inputs, peer-reviewed indices, versioned scoring &mdash; built for
            the kind of scrutiny that auditors and regulators bring.
          </p>
        </div>

        <ol className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s) => (
            <li key={s.step} className="flex flex-col gap-3 rounded-xl border border-border bg-card p-6">
              <div className="flex items-center justify-between">
                <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary/10 text-primary">
                  <s.icon className="h-5 w-5" strokeWidth={2.2} />
                </div>
                <span className="font-mono text-xs text-muted-foreground">{s.step}</span>
              </div>
              <h3 className="text-lg font-semibold tracking-tight">{s.title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{s.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
