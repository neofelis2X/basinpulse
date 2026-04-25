import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"

const TECH = [
  {
    name: "Copernicus Sentinel-2",
    role: "Water & vegetation indices",
    detail: "NDWI, NDVI, Chl-a proxy, turbidity — 10 m resolution, 5-day revisit. The primary source for all three satellite sub-scores.",
    badge: "Optical · 10 m",
  },
  {
    name: "Copernicus Sentinel-1 SAR",
    role: "All-weather soil moisture",
    detail: "Cloud-penetrating radar enables monitoring during rain events — exactly when ground water risk peaks. Feeds the Quantity sub-score.",
    badge: "SAR · 6-day",
  },
  {
    name: "Copernicus Climate Data Store",
    role: "Precipitation reanalysis",
    detail: "ERA5 monthly precipitation percentiles vs. the 1981–2010 climatology baseline. Drought and flood context for every basin.",
    badge: "ERA5 · global",
  },
  {
    name: "Galileo / EGNOS",
    role: "Precise asset positioning",
    detail: "Sub-metre certified coordinates for farms and facilities enable accurate basin attribution and pixel-level evalscript clipping — the difference between a farm in the protected zone and one outside it.",
    badge: "< 1 m accuracy",
  },
]

const EU_GOALS = [
  { ref: "WFD 2000/60/EC", text: "Water Framework Directive — good ecological status by 2027" },
  { ref: "EU Bio Strategy", text: "Biodiversity Strategy 2030 — restore 30% of degraded ecosystems" },
  { ref: "EU NRL 2024",     text: "Nature Restoration Law — legally binding river & wetland targets" },
  { ref: "CSRD / CSDDD",   text: "Corporate sustainability due diligence — water as a material risk" },
]

export function EUSpace() {
  return (
    <section id="eu-space" className="border-b border-border/60">
      <div className="mx-auto max-w-7xl px-4 py-20 md:px-6 md:py-28">

        {/* Header */}
        <div className="flex max-w-2xl flex-col gap-4">
          <div className="flex items-center gap-3">
            <span className="text-xs font-medium uppercase tracking-[0.2em] text-primary">
              EU Space Programme
            </span>
            <span className="rounded-full border border-primary/30 bg-primary/5 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-primary">
              CASSINI Space for Water
            </span>
          </div>
          <h2 className="text-balance text-3xl font-semibold tracking-tight md:text-4xl">
            100% EU space data — open, scientific, continuously updated.
          </h2>
          <p className="text-pretty text-base leading-relaxed text-muted-foreground">
            BasinPulse is built entirely on the EU Space Programme. Every Basin Health Score
            is computed from Copernicus satellite observations and Galileo-certified asset
            coordinates — no proprietary black-box data, no vendor lock-in. The same
            infrastructure the EU uses to monitor its own water policy goals.
          </p>
        </div>

        {/* Tech cards */}
        <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {TECH.map((t) => (
            <div key={t.name} className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5">
              <div className="flex items-start justify-between gap-2">
                <span className="h-2 w-2 mt-1.5 shrink-0 rounded-full bg-primary" />
                <span className="ml-auto rounded-full border border-border bg-muted/50 px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
                  {t.badge}
                </span>
              </div>
              <div>
                <div className="text-sm font-semibold tracking-tight">{t.name}</div>
                <div className="mt-0.5 text-xs font-medium text-primary">{t.role}</div>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">{t.detail}</p>
            </div>
          ))}
        </div>

        {/* EU policy goals strip */}
        <div className="mt-12 overflow-hidden rounded-xl border border-border bg-muted/30">
          <div className="border-b border-border/60 px-5 py-3">
            <div className="text-xs font-medium uppercase tracking-[0.15em] text-muted-foreground">
              EU policy goals BasinPulse helps companies address
            </div>
          </div>
          <div className="grid divide-y divide-border/60 md:grid-cols-2 md:divide-x md:divide-y-0">
            {EU_GOALS.map((g, i) => (
              <div
                key={g.ref}
                className={`flex items-start gap-3 px-5 py-3.5 ${i > 1 ? "md:border-t md:border-border/60" : ""}`}
              >
                <span className="mt-0.5 shrink-0 rounded border border-border bg-background px-1.5 py-0.5 font-mono text-[10px] font-semibold text-primary">
                  {g.ref}
                </span>
                <span className="text-sm text-muted-foreground">{g.text}</span>
              </div>
            ))}
          </div>
        </div>

        {/* CTA */}
        <div className="mt-10 flex flex-wrap items-center gap-4">
          <Button asChild>
            <Link href="/portfolio">
              See live basin scores
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/#methodology">How the scoring works</Link>
          </Button>
          <span className="text-xs text-muted-foreground">
            Presented at the 11th CASSINI Hackathon · Space for Water · April 2026
          </span>
        </div>
      </div>
    </section>
  )
}
