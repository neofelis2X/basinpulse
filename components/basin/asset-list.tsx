import Link from "next/link"
import type { Asset } from "@/lib/basins"
import { RagPill } from "@/components/rag-pill"
import { ArrowUpRight, Anchor, Factory, Mountain, Wheat, Server, Construction } from "lucide-react"

const ICON: Record<Asset["type"], typeof Anchor> = {
  port: Anchor,
  factory: Factory,
  dam: Construction,
  agriculture: Wheat,
  mine: Mountain,
  datacenter: Server,
}

export function AssetList({ assets }: { assets: Asset[] }) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="border-b border-border bg-muted/40 px-4 py-2.5">
        <div className="text-sm font-semibold">Assets in this basin</div>
        <div className="text-xs text-muted-foreground">Click through for pixel-level verification</div>
      </div>
      <ul className="divide-y divide-border">
        {assets.map((a) => {
          const Icon = ICON[a.type]
          return (
            <li key={a.id}>
              <Link
                href={`/asset/${a.id}`}
                className="flex items-center gap-4 px-4 py-3 transition-colors hover:bg-muted/40"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                  <Icon className="h-4 w-4" />
                </span>
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate font-medium">{a.name}</span>
                  <span className="truncate text-xs text-muted-foreground">{a.operator}</span>
                </div>
                <div className="hidden flex-col items-end gap-0.5 sm:flex">
                  <span className="font-mono text-xs tabular-nums">${a.exposureUsdM}M</span>
                  <span className="text-[11px] text-muted-foreground">exposure</span>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span className="font-mono text-base font-semibold tabular-nums">{a.score}</span>
                  <RagPill status={a.status} size="sm" />
                </div>
                <ArrowUpRight className="h-4 w-4 text-muted-foreground" />
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
