import { notFound } from "next/navigation"
import Link from "next/link"
import { ChevronRight, Download } from "lucide-react"
import { SiteHeader } from "@/components/site-header"
import { SiteFooter } from "@/components/site-footer"
import { BASINS, getBasin } from "@/lib/basins"
import { RagPill } from "@/components/rag-pill"
import { Button } from "@/components/ui/button"
import { ImageryViewer } from "@/components/basin/imagery-viewer"
import { SubIndicesGrid } from "@/components/basin/sub-indices"
import { SignalsFeed } from "@/components/basin/signals"
import { AssetList } from "@/components/basin/asset-list"
import { BasinMetaPanel } from "@/components/basin/meta-panel"
import { IndexTimeseries } from "@/components/index-timeseries"

export function generateStaticParams() {
  return BASINS.map((b) => ({ id: b.id }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const b = getBasin(id)
  if (!b) return { title: "Basin · BasinPulse" }
  return {
    title: `${b.name} · BasinPulse`,
    description: `Live Basin Health Score, sub-indices and Sentinel-2 imagery for the ${b.name}.`,
  }
}

export default async function BasinPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const basin = getBasin(id)
  if (!basin) notFound()

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">
        {/* Breadcrumb + header */}
        <div className="border-b border-border/60 bg-muted/30">
          <div className="mx-auto max-w-7xl px-4 py-6 md:px-6 md:py-8">
            <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-xs text-muted-foreground">
              <Link href="/portfolio" className="hover:text-foreground">
                Portfolio
              </Link>
              <ChevronRight className="h-3 w-3" />
              <span className="text-foreground">{basin.name}</span>
            </nav>
            <div className="mt-3 flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
              <div className="flex flex-col gap-2">
                <span className="text-xs font-medium uppercase tracking-[0.2em] text-primary">
                  Basin
                </span>
                <h1 className="text-balance text-3xl font-semibold tracking-tight md:text-4xl">
                  {basin.name}
                </h1>
                <p className="text-sm text-muted-foreground">
                  {basin.region} &middot; {basin.areaKm2.toLocaleString()} km² &middot;{" "}
                  {basin.populationM.toFixed(1)}M people
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-3 rounded-lg border border-border bg-card px-4 py-2">
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
                      Basin Health
                    </div>
                    <div className="flex items-baseline gap-2">
                      <span className="text-2xl font-semibold tabular-nums">{basin.score}</span>
                      <span
                        className={
                          "text-xs font-medium " +
                          (basin.trend < 0
                            ? "text-[var(--rag-red)]"
                            : basin.trend > 0
                              ? "text-[var(--rag-green)]"
                              : "text-muted-foreground")
                        }
                      >
                        {basin.trend > 0 ? "+" : ""}
                        {basin.trend}
                      </span>
                    </div>
                  </div>
                  <RagPill status={basin.status} />
                </div>
                <Button size="sm" variant="outline" asChild>
                  <Link href={`/client/${basin.id}`}>
                    <Download className="mr-1.5 h-3.5 w-3.5" />
                    Client view
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </div>

        <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-8 md:px-6 md:py-10">
          {/* Imagery */}
          <ImageryViewer basinId={basin.id} defaultLayer="ndwi" />

          {/* Sub-indices */}
          <section className="flex flex-col gap-3">
            <header className="flex items-baseline justify-between gap-3">
              <h2 className="text-lg font-semibold tracking-tight">Sub-indices</h2>
              <span className="text-xs text-muted-foreground">
                Five drivers of the Basin Health Score
              </span>
            </header>
            <SubIndicesGrid items={basin.subIndices} />
          </section>

          {/* Two-column: charts + sidebar */}
          <section className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 flex flex-col gap-6">
              <div className="rounded-xl border border-border bg-card p-4 md:p-5">
                <header className="mb-3 flex items-baseline justify-between">
                  <h3 className="text-sm font-semibold">Index time-series</h3>
                  <span className="text-[11px] text-muted-foreground">
                    Sentinel-2 L2A &middot; 15-day aggregation &middot; cloud-cover ≤ 40%
                  </span>
                </header>
                <div className="grid gap-6 md:grid-cols-2">
                  <IndexTimeseries basinId={basin.id} index="ndwi" />
                  <IndexTimeseries basinId={basin.id} index="ndvi" />
                </div>
                <div className="mt-6">
                  <IndexTimeseries basinId={basin.id} index="ndmi" height={200} />
                </div>
              </div>
              <AssetList assets={basin.assets} />
            </div>
            <aside className="flex flex-col gap-6">
              <BasinMetaPanel basin={basin} />
              <SignalsFeed signals={basin.signals} />
            </aside>
          </section>
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
