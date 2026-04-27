"use client"

import { useRouter } from "next/navigation"
import { BASINS } from "@/lib/basins"
import { ArrowLeftRight } from "lucide-react"

type Props = {
  basinIdA: string
  basinIdB: string
}

function otherBasinId(exclude: string): string {
  return BASINS.find((b) => b.id !== exclude)?.id ?? exclude
}

export function CompareBasinControls({ basinIdA, basinIdB }: Props) {
  const router = useRouter()

  function navigate(nextA: string, nextB: string) {
    let a = nextA
    let b = nextB
    if (a === b) b = otherBasinId(a)
    router.push(`/compare?a=${encodeURIComponent(a)}&b=${encodeURIComponent(b)}`)
  }

  return (
    <div className="mb-8 flex flex-col gap-4 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="grid flex-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
            Basin A
          </label>
          <select
            value={basinIdA}
            onChange={(e) => navigate(e.target.value, basinIdB)}
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary"
          >
            {BASINS.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
            Basin B
          </label>
          <select
            value={basinIdB}
            onChange={(e) => navigate(basinIdA, e.target.value)}
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary"
          >
            {BASINS.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
      </div>
      <button
        type="button"
        onClick={() => navigate(basinIdB, basinIdA)}
        className="inline-flex shrink-0 items-center justify-center gap-2 rounded-md border border-border bg-muted/40 px-4 py-2 text-sm font-medium text-foreground hover:bg-muted/60"
      >
        <ArrowLeftRight className="h-4 w-4" />
        Swap
      </button>
    </div>
  )
}
