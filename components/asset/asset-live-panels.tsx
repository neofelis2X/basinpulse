"use client"

import type { Asset } from "@/lib/basins"
import type { LiveScoreResponse } from "@/lib/live-score"
import { AuditTrail } from "@/components/asset/audit-trail"
import { FrameworkExport } from "@/components/asset/framework-export"
import { useLiveScoreAutoRefresh } from "@/components/live-score-auto-refresh"

export function AssetAuditTrailLive({
  asset,
  initialScore,
}: {
  asset: Asset
  initialScore?: LiveScoreResponse
}) {
  const { liveScore, isRefreshing } = useLiveScoreAutoRefresh({ basinId: asset.basinId, initialScore })

  return (
    <div className="flex flex-col gap-2">
      <div className="font-mono text-[11px] text-muted-foreground">
        {isRefreshing ? "Refreshing basin score…" : liveScore ? "Using live basin score" : "Using snapshot fallback"}
      </div>
      <AuditTrail asset={asset} liveScore={liveScore} />
    </div>
  )
}

export function AssetFrameworkExportLive({
  asset,
  initialScore,
}: {
  asset: Asset
  initialScore?: LiveScoreResponse
}) {
  const { liveScore, isRefreshing } = useLiveScoreAutoRefresh({ basinId: asset.basinId, initialScore })
  return <FrameworkExport asset={asset} liveScore={liveScore} isRefreshing={isRefreshing} />
}
