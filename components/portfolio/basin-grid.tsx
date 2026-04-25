"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowRight } from "lucide-react"
import { BASINS } from "@/lib/basins"
import { RagPill } from "@/components/rag-pill"
import { SatelliteImage } from "@/components/satellite-image"

const STATUS_ORDER = { red: 0, amber: 1, green: 2 }

const SORTED_BASINS = [...BASINS].sort(
  (a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || a.score - b.score,
)

export function BasinGrid() {
  const router = useRouter()
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {SORTED_BASINS.map((b) => (
        <Link
          key={b.id}
          href={`/basin/${b.id}`}
          className="group relative overflow-hidden rounded-xl border border-border bg-card transition-all hover:border-primary/40 hover:shadow-lg"
        >
          <SatelliteImage
            basinId={b.id}
            layer="ndwi"
            width={780}
            height={300}
            cloudCover={30}
            alt={`Sentinel-2 NDWI of ${b.name}`}
            aspectClassName="aspect-[16/7]"
            className="rounded-none border-0"
          />

          <div className="flex flex-col gap-3 p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="font-semibold tracking-tight">{b.name}</div>
                <div className="text-xs text-muted-foreground">{b.region}</div>
              </div>
              <RagPill status={b.status} size="sm" />
            </div>

            <div className="flex items-end justify-between">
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

            <div className="flex items-center justify-between border-t border-border/70 pt-3 text-xs text-muted-foreground">
              <div className="flex flex-wrap gap-1.5">
                {b.subIndices.slice(0, 3).map((s) => (
                  <span
                    key={s.key}
                    className="rounded-md border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px]"
                  >
                    {s.key}&nbsp;{s.score}
                  </span>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={(e) => { e.preventDefault(); e.stopPropagation(); router.push(`/client/${b.id}`) }}
                  className="rounded border border-border bg-muted/60 px-2 py-0.5 text-[10px] font-medium text-muted-foreground hover:text-foreground"
                >
                  Client view
                </button>
                <span className="inline-flex items-center gap-1 font-medium text-foreground transition-transform group-hover:translate-x-0.5">
                  Open
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </div>
          </div>
        </Link>
      ))}
    </div>
  )
}
