"use client"

import Link from "next/link"
import { Download } from "lucide-react"
import { Button } from "@/components/ui/button"
import { RagPill } from "@/components/rag-pill"
import { SubIndicesGrid } from "@/components/basin/sub-indices"
import { BasinMetaPanel } from "@/components/basin/meta-panel"
import { SignalsFeed } from "@/components/basin/signals"
import type { Basin } from "@/lib/basins"
import type { LiveScoreResponse } from "@/lib/live-score"
import { useLiveScoreAutoRefresh } from "@/components/live-score-auto-refresh"

export function BasinLiveScoreCard({
  basin,
  initialScore,
}: {
  basin: Basin
  initialScore?: LiveScoreResponse
}) {
  const { liveScore, isRefreshing } = useLiveScoreAutoRefresh({ basinId: basin.id, initialScore })
  const statusLabel = isRefreshing
    ? "Basin score is refreshing"
    : liveScore
      ? "Basin score is updating automatically"
      : "Basin score is showing cached data"
  const displayBasin = liveScore
    ? {
        ...basin,
        score: liveScore.headline.score,
        status: liveScore.headline.status,
        trend: liveScore.headline.trend,
      }
    : basin

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="flex items-center gap-3 rounded-lg border border-border bg-card px-4 py-2">
        <div>
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
            Basin Health
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-semibold tabular-nums">{displayBasin.score}</span>
            <span
              className={
                "text-xs font-medium " +
                (displayBasin.trend < 0
                  ? "text-[var(--rag-red)]"
                  : displayBasin.trend > 0
                    ? "text-[var(--rag-green)]"
                    : "text-muted-foreground")
              }
            >
              {displayBasin.trend > 0 ? "+" : ""}
              {displayBasin.trend}
            </span>
          </div>
        </div>
        <RagPill status={displayBasin.status} />
        <span
          className={
            "h-2 w-2 rounded-full " +
            (isRefreshing ? "bg-[var(--rag-amber)] animate-pulse" : liveScore ? "bg-[var(--rag-green)]" : "bg-muted-foreground/60")
          }
          aria-label={statusLabel}
          title={statusLabel}
        />
      </div>
      <Button size="sm" variant="outline" asChild>
        <Link href={`/client/${displayBasin.id}`}>
          <Download className="mr-1.5 h-3.5 w-3.5" />
          Client view
        </Link>
      </Button>
    </div>
  )
}

export function BasinLiveSections({
  basin,
  initialScore,
}: {
  basin: Basin
  initialScore?: LiveScoreResponse
}) {
  const { liveScore, isRefreshing } = useLiveScoreAutoRefresh({ basinId: basin.id, initialScore })
  const displayBasin = liveScore
    ? {
        ...basin,
        score: liveScore.headline.score,
        status: liveScore.headline.status,
        trend: liveScore.headline.trend,
        subIndices: liveScore.subIndices,
      }
    : basin

  return (
    <section className="grid gap-6 lg:grid-cols-3">
      <div className="lg:col-span-2 flex flex-col gap-6">
        <section className="flex flex-col gap-3">
          <header className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3">
            <h2 className="text-lg font-semibold tracking-tight">Sub-indices</h2>
            <span className="text-xs text-muted-foreground sm:text-right">Five drivers of the Basin Health Score</span>
          </header>
          <SubIndicesGrid items={displayBasin.subIndices} />
        </section>
      </div>
      <aside className="flex flex-col gap-6">
        <BasinMetaPanel basin={displayBasin} />
        <SignalsFeed signals={displayBasin.signals} alerts={liveScore?.alerts} />
      </aside>
    </section>
  )
}
