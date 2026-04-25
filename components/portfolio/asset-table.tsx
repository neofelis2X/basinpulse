import Link from "next/link"
import { BASINS } from "@/lib/basins"
import { RagPill } from "@/components/rag-pill"
import { ArrowUpRight } from "lucide-react"

export function AssetTable() {
  const assets = BASINS.flatMap((b) =>
    b.assets.map((a) => ({ ...a, basinName: b.name, basinRegion: b.region })),
  ).sort((a, b) => a.score - b.score)

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex items-center justify-between border-b border-border bg-muted/40 px-4 py-3">
        <div>
          <div className="text-sm font-semibold">Exposed assets</div>
          <div className="text-xs text-muted-foreground">
            Pixel-verified status across the customer asset register
          </div>
        </div>
        <span className="font-mono text-[11px] text-muted-foreground">
          {assets.length} assets
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-background text-left text-[11px] uppercase tracking-wider text-muted-foreground">
              <th className="px-4 py-2 font-medium">Asset</th>
              <th className="px-4 py-2 font-medium">Basin</th>
              <th className="px-4 py-2 font-medium">Operator</th>
              <th className="px-4 py-2 font-medium">Frameworks</th>
              <th className="px-4 py-2 font-medium text-right">Exposure</th>
              <th className="px-4 py-2 font-medium text-right">BHS</th>
              <th className="px-4 py-2 font-medium">Status</th>
              <th className="px-4 py-2" />
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {assets.map((a) => (
              <tr key={a.id} className="hover:bg-muted/40">
                <td className="px-4 py-3 font-medium">{a.name}</td>
                <td className="px-4 py-3 text-muted-foreground">{a.basinName}</td>
                <td className="px-4 py-3 text-muted-foreground">{a.operator}</td>
                <td className="px-4 py-3">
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
                <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">
                  ${a.exposureUsdM}M
                </td>
                <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">{a.score}</td>
                <td className="px-4 py-3">
                  <RagPill status={a.status} size="sm" />
                </td>
                <td className="px-4 py-3">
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
