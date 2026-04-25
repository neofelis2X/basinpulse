import Link from "next/link"
import { BASINS } from "@/lib/basins"
import type { LiveScoreResponse } from "@/lib/live-score"
import { RagPill } from "@/components/rag-pill"
import { ArrowUpRight } from "lucide-react"

export function AssetTable({ scores = [] }: { scores?: LiveScoreResponse[] }) {
  const byBasin = new Map(scores.map((score) => [score.basinId, score]))
  const assets = BASINS.flatMap((b) =>
    b.assets.map((a) => {
      const score = byBasin.get(b.id)
      return {
        ...a,
        basinName: b.name,
        basinRegion: b.region,
        basinScore: score?.headline.score ?? b.score,
        basinStatus: score?.headline.status ?? b.status,
      }
    }),
  ).sort((a, b) => a.score - b.score)

  return (
    <div className="min-w-0 overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex flex-col gap-1 border-b border-border bg-muted/40 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-0">
        <div>
          <div className="text-sm font-semibold">Exposed assets</div>
          <div className="text-xs text-muted-foreground">
            Pixel-verified status across the customer asset register
          </div>
        </div>
        <span className="font-mono text-[11px] text-muted-foreground sm:shrink-0">
          {assets.length} assets
        </span>
      </div>
      <div className="overflow-x-auto overscroll-x-contain">
        <table className="w-full min-w-[48rem] text-sm">
          <thead>
            <tr className="border-b border-border bg-background text-left text-[11px] uppercase tracking-wider text-muted-foreground">
              <th className="sticky left-0 z-20 bg-background px-3 py-2 pl-3 font-medium shadow-[1px_0_0_0_hsl(var(--border))] sm:px-4">
                Asset
              </th>
              <th className="px-3 py-2 font-medium sm:px-4">Basin</th>
              <th className="px-3 py-2 font-medium sm:px-4">Operator</th>
              <th className="px-3 py-2 font-medium sm:px-4">Frameworks</th>
              <th className="px-3 py-2 text-right font-medium sm:px-4">Exposure</th>
              <th className="px-3 py-2 text-right font-medium sm:px-4">BHS</th>
              <th className="px-3 py-2 font-medium sm:px-4">Status</th>
              <th className="px-3 py-2 sm:px-4" />
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {assets.map((a) => (
              <tr key={a.id} className="group hover:bg-muted/40">
                <td
                  className="sticky left-0 z-10 max-w-[12rem] bg-card px-3 py-3 pl-3 font-medium shadow-[1px_0_0_0_hsl(var(--border))] group-hover:bg-muted/40 sm:max-w-none sm:px-4"
                  title={a.name}
                >
                  <span className="line-clamp-2 sm:line-clamp-none">{a.name}</span>
                </td>
                <td className="px-3 py-3 text-muted-foreground sm:px-4">{a.basinName}</td>
                <td className="px-3 py-3 text-muted-foreground sm:px-4">{a.operator}</td>
                <td className="px-3 py-3 sm:px-4">
                  <div className="flex flex-wrap gap-1">
                    {a.frameworks.map((f) => (
                      <span
                        key={f}
                        className="rounded-md border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground"
                      >
                        {f}
                      </span>
                    ))}
                  </div>
                </td>
                <td className="px-3 py-3 text-right font-mono text-xs tabular-nums sm:px-4">
                  ${a.exposureUsdM}M
                </td>
                <td className="px-3 py-3 text-right font-mono text-xs tabular-nums sm:px-4">{a.score}</td>
                <td className="px-3 py-3 sm:px-4">
                  <RagPill status={a.status} size="sm" />
                </td>
                <td className="px-3 py-3 sm:px-4">
                  <Link
                    href={`/asset/${a.id}`}
                    className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                  >
                    Open
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
