"use client"

import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { BASINS } from "@/lib/basins"
import type { LiveScoreResponse } from "@/lib/live-score"
import { RagPill } from "@/components/rag-pill"
import { SatelliteImage } from "@/components/satellite-image"
import { DataStateBadge } from "@/components/data-state-badge"

const STATUS_ORDER = { red: 0, amber: 1, green: 2 }

export function BasinGrid({ scores = [] }: { scores?: LiveScoreResponse[] }) {
  const isEuropean = (region: string) => /europe/i.test(region)
  const byBasin = new Map(scores.map((score) => [score.basinId, score]))
  const sortedBasins = BASINS.map((basin) => {
    const score = byBasin.get(basin.id)
    return {
      ...basin,
      score: score?.headline.score ?? basin.score,
      status: score?.headline.status ?? basin.status,
      trend: score?.headline.trend ?? basin.trend,
      subIndices: score?.subIndices ?? basin.subIndices,
      sourceState: score?.sourceStates.sentinel2,
    }
  }).sort((a, b) => {
    const europePriority = Number(isEuropean(b.region)) - Number(isEuropean(a.region))
    if (europePriority !== 0) return europePriority
    return STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || a.score - b.score
  })

  return (
    <div className="grid items-stretch gap-4 md:grid-cols-2 xl:grid-cols-3">
      {sortedBasins.map((b) => (
        <article
          key={b.id}
          className="group flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card transition-all hover:border-primary/40 hover:shadow-lg"
        >
          <Link href={`/basin/${b.id}`} aria-label={`Open ${b.name} Basin Dashboard`}>
            <SatelliteImage
              basinId={b.id}
              layer="true"
              width={780}
              height={300}
              cloudCover={30}
              errorMode="neutral"
              showLayerChip={false}
              alt={`Sentinel-2 true color of ${b.name}`}
              aspectClassName="aspect-[16/7]"
              className="rounded-none border-0"
            />
          </Link>

          <div className="flex flex-1 flex-col gap-3 p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <Link
                  href={`/basin/${b.id}`}
                  className="line-clamp-2 font-semibold tracking-tight hover:text-primary"
                >
                  {b.name}
                </Link>
                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                  <span className="line-clamp-1">{b.region}</span>
                  {b.sourceState && <DataStateBadge state={b.sourceState} />}
                </div>
              </div>
              <div className="shrink-0">
                <RagPill status={b.status} size="sm" />
              </div>
            </div>

            <div className="flex min-h-[64px] items-end justify-between gap-3">
              <div>
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
                  Basin Health
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-semibold tracking-tight">{b.score}</span>
                  <span
                    className={
                      "text-xs font-medium " +
                      (b.trend < 0
                        ? "text-[var(--rag-red)]"
                        : b.trend > 0
                          ? "text-[var(--rag-green)]"
                          : "text-muted-foreground")
                    }
                  >
                    {b.trend > 0 ? "+" : ""}
                    {b.trend}
                  </span>
                </div>
              </div>
              <div className="text-right text-xs text-muted-foreground">
                <div>{b.assetCount} assets</div>
                <div>{b.populationM.toFixed(1)}M people</div>
              </div>
            </div>

            <div className="mt-auto grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3 border-t border-border/70 pt-3 text-xs text-muted-foreground">
              <div className="flex min-w-0 flex-wrap gap-1.5">
                {b.subIndices.slice(0, 3).map((s) => (
                  <span
                    key={s.key}
                    className="rounded-md border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px]"
                  >
                    {s.key}&nbsp;{s.score}
                  </span>
                ))}
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Link
                  href={`/client/${b.id}`}
                  className="rounded border border-border bg-muted/60 px-2 py-0.5 text-[10px] font-medium text-muted-foreground hover:text-foreground"
                >
                  Client view
                </Link>
                <Link
                  href={`/basin/${b.id}`}
                  className="inline-flex items-center gap-1 font-medium text-foreground transition-transform group-hover:translate-x-0.5"
                >
                  Open
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </article>
      ))}
    </div>
  )
}
