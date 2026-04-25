"use client"

import { useState } from "react"
import { SatelliteImage } from "@/components/satellite-image"
import { cn } from "@/lib/utils"

const LAYERS = [
  { id: "true", label: "True colour", desc: "Sentinel-2 RGB (B04/B03/B02)" },
  { id: "ndwi", label: "NDWI", desc: "Surface water index (B03–B08)" },
  { id: "ndvi", label: "NDVI", desc: "Vegetation vigour (B08–B04)" },
  { id: "mndwi", label: "MNDWI", desc: "Modified NDWI (B03–B11)" },
] as const

type Layer = (typeof LAYERS)[number]["id"]

export function ImageryViewer({
  basinId,
  assetId,
  defaultLayer = "true",
}: {
  basinId?: string
  assetId?: string
  defaultLayer?: Layer
}) {
  const [layer, setLayer] = useState<Layer>(defaultLayer)
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-muted/40 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold">Sentinel-2 imagery</span>
          <span className="text-xs text-muted-foreground">last 90 days, lowest cloud cover</span>
        </div>
        <div
          role="tablist"
          aria-label="Imagery layer"
          className="inline-flex items-center gap-1 rounded-md border border-border bg-background p-1"
        >
          {LAYERS.map((l) => (
            <button
              key={l.id}
              role="tab"
              aria-selected={layer === l.id}
              onClick={() => setLayer(l.id)}
              className={cn(
                "rounded px-2.5 py-1 text-xs font-medium transition-colors",
                layer === l.id
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {l.label}
            </button>
          ))}
        </div>
      </div>
      <SatelliteImage
        basinId={basinId}
        assetId={assetId}
        layer={layer}
        width={1400}
        height={620}
        cloudCover={30}
        alt={`Sentinel-2 ${layer} layer`}
        aspectClassName="aspect-[16/7]"
        className="rounded-none border-0"
      />
      <div className="border-t border-border bg-background px-4 py-2 text-[11px] text-muted-foreground">
        {LAYERS.find((l) => l.id === layer)?.desc}
      </div>
    </div>
  )
}
