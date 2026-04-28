import { notFound } from "next/navigation"
import Link from "next/link"
import { ChevronRight } from "lucide-react"
import { SiteHeader } from "@/components/site-header"
import { SiteFooter } from "@/components/site-footer"
import { BASINS, getBasin, getProjectsForBasin } from "@/lib/basins"
import { ImageryViewer } from "@/components/basin/imagery-viewer"
import { AssetList } from "@/components/basin/asset-list"
import { IndexTimeseries } from "@/components/index-timeseries"
import { getScoreSnapshot } from "@/lib/score-snapshots"
import { BasinLiveScoreCard, BasinLiveSections } from "@/components/basin/basin-live-sections"
import { ProjectCard } from "@/components/projects/project-card"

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
  const scoreSnapshot = getScoreSnapshot(id)
  const projects = getProjectsForBasin(id)
  const displayBasin = scoreSnapshot
    ? {
        ...basin,
        score: scoreSnapshot.headline.score,
        status: scoreSnapshot.headline.status,
        trend: scoreSnapshot.headline.trend,
        subIndices: scoreSnapshot.subIndices,
      }
    : basin

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader backTo={{ href: "/portfolio", label: "Back to portfolio" }} />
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
                  {displayBasin.region} &middot; {displayBasin.areaKm2.toLocaleString()} km² &middot;{" "}
                  {displayBasin.populationM.toFixed(1)}M people
                </p>
              </div>
              <BasinLiveScoreCard basin={displayBasin} initialScore={scoreSnapshot ?? undefined} />
            </div>
          </div>
        </div>

        <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-8 md:px-6 md:py-10">
          {/* Imagery */}
          <ImageryViewer basinId={displayBasin.id} defaultLayer="true" />
          <BasinLiveSections basin={displayBasin} initialScore={scoreSnapshot ?? undefined} />

          {/* Two-column: charts + sidebar */}
          <div className="rounded-xl border border-border bg-card p-4 md:p-5">
            <header className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
              <h3 className="text-sm font-semibold">Index time-series</h3>
              <span className="text-[11px] text-muted-foreground sm:text-right">
                Sentinel-2 L2A &middot; 15-day aggregation &middot; cloud-cover ≤ 40%
              </span>
            </header>
            <div className="grid gap-6 md:grid-cols-2">
              <IndexTimeseries basinId={displayBasin.id} index="ndwi" />
              <IndexTimeseries basinId={displayBasin.id} index="ndvi" />
            </div>
            <div className="mt-6 grid gap-6 md:grid-cols-2">
              <IndexTimeseries basinId={displayBasin.id} index="ndmi" height={200} />
              <IndexTimeseries basinId={displayBasin.id} index="turbidity" height={200} />
            </div>
            <div className="mt-6">
              <IndexTimeseries basinId={displayBasin.id} index="chla" height={180} />
            </div>
          </div>
          <AssetList assets={displayBasin.assets} />

          {/* Restoration projects */}
          {projects.length > 0 && (
            <section>
              <div className="mb-4 flex items-baseline justify-between">
                <h3 className="text-sm font-semibold">Restoration Projects</h3>
                <Link
                  href={`/projects?basin=${basin.id}`}
                  className="text-xs text-primary hover:underline"
                >
                  View all ({projects.length}) →
                </Link>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {projects.map((p) => (
                  <ProjectCard key={p.id} project={p} compact />
                ))}
              </div>
            </section>
          )}
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
