"use client"

import { useState } from "react"
import type { Asset } from "@/lib/basins"
import type { LiveScoreResponse } from "@/lib/live-score"
import { FileDown } from "lucide-react"
import { Button } from "@/components/ui/button"

const MAPPING: Record<
  "CSRD" | "CSDDD" | "SBTN" | "TNFD" | "CDP",
  { datapoint: string; description: string }
> = {
  CSRD: { datapoint: "ESRS E3-4", description: "Water consumption · areas of water stress flag" },
  CSDDD: { datapoint: "Article 8", description: "Adverse-impact identification & prioritisation" },
  SBTN: { datapoint: "Step 3 — Quantity", description: "Local water-quantity target inputs" },
  TNFD: { datapoint: "LEAP — Locate", description: "Sensitive-location screening evidence" },
  CDP: { datapoint: "W1.2b", description: "Water-related risks at facility level" },
}

async function fetchLiveScore(asset: Asset, fallback?: LiveScoreResponse): Promise<LiveScoreResponse | undefined> {
  try {
    const res = await fetch(`/api/score/${asset.basinId}`, { cache: "no-store" })
    if (!res.ok) throw new Error(`Score API returned ${res.status}`)
    return (await res.json()) as LiveScoreResponse
  } catch (err) {
    console.error("Failed to fetch live score for export; using snapshot fallback", {
      assetId: asset.id,
      basinId: asset.basinId,
      error: err instanceof Error ? err.message : String(err),
    })
    return fallback
  }
}

function downloadJson(asset: Asset, liveScore?: LiveScoreResponse) {
  const payload = {
    assetId: asset.id,
    assetName: asset.name,
    basinId: asset.basinId,
    score: liveScore?.headline.score ?? asset.score,
    status: liveScore?.headline.status ?? asset.status,
    exposureUsdM: asset.exposureUsdM,
    methodology: liveScore?.provenance.methodology ?? "bhs-v0.4.2",
    generatedAt: new Date().toISOString(),
    sourceMode: liveScore?.sourceMode ?? "demo_constants",
    provenance: liveScore
      ? {
          bbox: liveScore.provenance.bbox,
          dateRange: liveScore.provenance.dateRange,
          aggregationInterval: liveScore.provenance.aggregationInterval,
          resolutionMeters: liveScore.provenance.resolutionMeters,
          evalscript: liveScore.provenance.evalscript,
          scenes: liveScore.provenance.scenes,
          sourceStates: liveScore.sourceStates,
          partialFailures: liveScore.partialFailures,
        }
      : undefined,
    galileoCertified: asset.galileo?.enhanced ?? false,
    frameworks: asset.frameworks.map((f) => ({
      framework: f,
      datapoint: MAPPING[f].datapoint,
      description: MAPPING[f].description,
      evidenceSource: liveScore
        ? `${liveScore.sourceStates.sentinel2.label}; ERA5 state: ${liveScore.sourceStates.era5.status}`
        : "BasinPulse baseline reference inputs",
    })),
  }
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = `basinpulse-${asset.id}-disclosure.json`
  a.click()
  URL.revokeObjectURL(url)
}

export function FrameworkExport({
  asset,
  liveScore,
  isRefreshing = false,
}: {
  asset: Asset
  liveScore?: LiveScoreResponse
  isRefreshing?: boolean
}) {
  const [isDownloading, setIsDownloading] = useState(false)

  async function handleDownload() {
    setIsDownloading(true)
    try {
      downloadJson(asset, liveScore ?? (await fetchLiveScore(asset)))
    } finally {
      setIsDownloading(false)
    }
  }

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex items-center justify-between border-b border-border bg-muted/40 px-4 py-2.5">
        <div>
          <div className="text-sm font-semibold">Disclosure-ready exports</div>
          <div className="text-xs text-muted-foreground">
            Pre-filled rows for each applicable framework · {isRefreshing ? "refreshing" : liveScore ? "live score" : "snapshot"}
          </div>
        </div>
        <Button size="sm" variant="outline" onClick={handleDownload} disabled={isDownloading}>
          <FileDown className="mr-1.5 h-3.5 w-3.5" />
          {isDownloading ? "Preparing…" : "Download all"}
        </Button>
      </div>
      <ul className="divide-y divide-border">
        {asset.frameworks.map((f) => {
          const m = MAPPING[f]
          return (
            <li key={f} className="flex items-start gap-3 px-4 py-3">
              <span className="rounded-md border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-primary">
                {f}
              </span>
              <div className="flex flex-1 flex-col gap-0.5">
                <span className="text-sm font-medium">{m.datapoint}</span>
                <span className="text-xs text-muted-foreground">{m.description}</span>
              </div>
              <Button size="sm" variant="ghost">
                <FileDown className="h-3.5 w-3.5" />
                <span className="sr-only">Download {f}</span>
              </Button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
