import { notFound } from "next/navigation"
import Link from "next/link"
import { ChevronRight, Download, MapPin } from "lucide-react"
import { SiteHeader } from "@/components/site-header"
import { SiteFooter } from "@/components/site-footer"
import { BASINS, getAsset, getBasin } from "@/lib/basins"
import { RagPill } from "@/components/rag-pill"
import { Button } from "@/components/ui/button"
import { ImageryViewer } from "@/components/basin/imagery-viewer"
import { IndexTimeseries } from "@/components/index-timeseries"
import { ScenesTable } from "@/components/asset/scenes-table"
import { getScoreSnapshot } from "@/lib/score-snapshots"
import { AssetAuditTrailLive, AssetFrameworkExportLive } from "@/components/asset/asset-live-panels"

export function generateStaticParams() {
  return BASINS.flatMap((b) => b.assets.map((a) => ({ id: a.id })))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const a = getAsset(id)
  if (!a) return { title: "Asset · BasinPulse" }
  return {
    title: `${a.name} · BasinPulse`,
    description: `Pixel-verified water-risk profile and audit trail for ${a.name}.`,
  }
}

export default async function AssetPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const asset = getAsset(id)
  if (!asset) notFound()
  const basin = getBasin(asset.basinId)!
  const scoreSnapshot = getScoreSnapshot(asset.basinId)

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader backTo={{ href: `/basin/${basin.id}`, label: `Back to ${basin.name}` }} />
      <main className="flex-1">
        {/* Breadcrumb + header */}
        <div className="border-b border-border/60 bg-muted/30">
          <div className="mx-auto max-w-7xl px-4 py-6 md:px-6 md:py-8">
            <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-xs text-muted-foreground">
              <Link href="/portfolio" className="hover:text-foreground">
                Portfolio
              </Link>
              <ChevronRight className="h-3 w-3" />
              <Link href={`/basin/${basin.id}`} className="hover:text-foreground">
                {basin.name}
              </Link>
              <ChevronRight className="h-3 w-3" />
              <span className="text-foreground">{asset.name}</span>
            </nav>
            <div className="mt-3 flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
              <div className="flex flex-col gap-2">
                <span className="text-xs font-medium uppercase tracking-[0.2em] text-primary">Asset</span>
                <h1 className="text-balance text-3xl font-semibold tracking-tight md:text-4xl">
                  {asset.name}
                </h1>
                <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                  <span>{asset.operator}</span>
                  <span aria-hidden>&middot;</span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />
                    <span className="font-mono text-xs">
                      {asset.center[0].toFixed(3)}, {asset.center[1].toFixed(3)}
                    </span>
                  </span>
                  <span aria-hidden>&middot;</span>
                  <span className="capitalize">{asset.type}</span>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-3 rounded-lg border border-border bg-card px-4 py-2">
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
                      Asset score
                    </div>
                    <div className="text-2xl font-semibold tabular-nums">{asset.score}</div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
                      Exposure
                    </div>
                    <div className="font-mono text-sm tabular-nums">${asset.exposureUsdM}M</div>
                  </div>
                  <RagPill status={asset.status} />
                </div>
                <Button size="sm" variant="outline">
                  <Download className="mr-1.5 h-3.5 w-3.5" />
                  Asset evidence pack
                </Button>
              </div>
            </div>
          </div>
        </div>

        <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-8 md:px-6 md:py-10">
          {/* Pixel-verified imagery viewer */}
          <ImageryViewer assetId={asset.id} defaultLayer="true" />

          {/* Two-column layout */}
          <section className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 flex flex-col gap-6">
              <div className="rounded-xl border border-border bg-card p-4 md:p-5">
                <header className="mb-3 flex items-baseline justify-between">
                  <h3 className="text-sm font-semibold">Index time-series at the asset footprint</h3>
                  <span className="text-[11px] text-muted-foreground">
                    Sentinel-2 L2A &middot; clipped to asset bbox
                  </span>
                </header>
                <div className="grid gap-6 md:grid-cols-2">
                  <IndexTimeseries assetId={asset.id} index="ndwi" />
                  <IndexTimeseries assetId={asset.id} index="ndvi" />
                </div>
                <div className="mt-6">
                  <IndexTimeseries assetId={asset.id} index="ndmi" height={200} />
                </div>
              </div>
              <ScenesTable assetId={asset.id} />
              <AssetAuditTrailLive asset={asset} initialScore={scoreSnapshot ?? undefined} />
            </div>
            <aside className="flex flex-col gap-6">
              <div className="overflow-hidden rounded-xl border border-border bg-card">
                <div className="border-b border-border bg-muted/40 px-4 py-2.5">
                  <div className="text-sm font-semibold">Asset profile</div>
                </div>
                <dl className="divide-y divide-border">
                  <Row k="Operator" v={asset.operator} />
                  <Row k="Type" v={<span className="capitalize">{asset.type}</span>} />
                  <Row k="Basin" v={<Link href={`/basin/${basin.id}`} className="hover:underline">{basin.name}</Link>} />
                  <Row k="Region" v={basin.region} />
                  <Row
                    k="Bounding box"
                    v={`${asset.bbox.map((c) => c.toFixed(4)).join(", ")}`}
                    mono
                  />
                  <Row k="Centre" v={`${asset.center[0].toFixed(4)}, ${asset.center[1].toFixed(4)}`} mono />
                  <Row k="Annual exposure" v={`$${asset.exposureUsdM}M`} mono />
                </dl>
              </div>
              <AssetFrameworkExportLive asset={asset} initialScore={scoreSnapshot ?? undefined} />
            </aside>
          </section>
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}

function Row({
  k,
  v,
  mono,
}: {
  k: string
  v: React.ReactNode
  mono?: boolean
}) {
  return (
    <div className="flex items-baseline justify-between gap-4 px-4 py-2.5">
      <dt className="text-xs uppercase tracking-wider text-muted-foreground">{k}</dt>
      <dd className={"text-right text-sm " + (mono ? "font-mono text-xs" : "")}>{v}</dd>
    </div>
  )
}
