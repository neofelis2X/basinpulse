import { NextResponse } from "next/server"
import {
  STATS_EVALSCRIPT_CHLA_PROXY,
  STATS_EVALSCRIPT_NDVI,
  STATS_EVALSCRIPT_NDWI,
  STATS_EVALSCRIPT_NDMI,
  STATS_EVALSCRIPT_TURBIDITY,
  getStatistics,
  isCdseConfigured,
  type BBox,
} from "@/lib/cdse"
import { getAsset, getBasin } from "@/lib/basins"

export const runtime = "nodejs"
export const revalidate = 3600

type Index = "ndwi" | "ndvi" | "ndmi" | "turbidity" | "chla"

const SCRIPTS: Record<Index, string> = {
  ndwi: STATS_EVALSCRIPT_NDWI,
  ndvi: STATS_EVALSCRIPT_NDVI,
  ndmi: STATS_EVALSCRIPT_NDMI,
  turbidity: STATS_EVALSCRIPT_TURBIDITY,
  chla: STATS_EVALSCRIPT_CHLA_PROXY,
}

const OUTPUT_KEYS: Record<Index, string> = {
  ndwi: "ndwi",
  ndvi: "ndvi",
  ndmi: "ndmi",
  turbidity: "turbidity",
  chla: "chla",
}

export type TimeseriesPoint = {
  date: string
  mean: number | null
  min: number | null
  max: number | null
  stDev: number | null
  sampleCount: number
}

/**
 * GET /api/cdse/timeseries?basin=rhine&index=ndwi&from=2023-01-01&to=2024-12-31&interval=P10D
 *
 * Returns aggregated index statistics from the Sentinel Hub Statistical API.
 */
export async function GET(req: Request) {
  const url = new URL(req.url)
  const basinId = url.searchParams.get("basin")
  const assetId = url.searchParams.get("asset")
  const index = (url.searchParams.get("index") ?? "ndwi") as Index
  const from = url.searchParams.get("from") ?? defaultFrom()
  const to = url.searchParams.get("to") ?? defaultTo()
  const interval = url.searchParams.get("interval") ?? "P15D"
  const maxCC = clampInt(url.searchParams.get("cc"), 0, 100, 40)
  const resolution = clampInt(url.searchParams.get("res"), 10, 500, 120)

  if (!SCRIPTS[index]) {
    return NextResponse.json({ error: `Unknown index "${index}"` }, { status: 400 })
  }

  let bbox: BBox | undefined
  if (assetId) {
    const a = getAsset(assetId)
    if (!a) return NextResponse.json({ error: "Asset not found" }, { status: 404 })
    bbox = a.bbox
  } else if (basinId) {
    const b = getBasin(basinId)
    if (!b) return NextResponse.json({ error: "Basin not found" }, { status: 404 })
    bbox = b.bbox
  } else {
    return NextResponse.json({ error: "Provide ?basin=<id> or ?asset=<id>" }, { status: 400 })
  }

  if (!isCdseConfigured()) {
    return NextResponse.json(
      {
        error: "CDSE credentials not configured",
        hint: "Set CDSE_CLIENT_ID and CDSE_CLIENT_SECRET in project env vars.",
        index,
        from,
        to,
        bbox,
        points: [] as TimeseriesPoint[],
      },
      { status: 503 },
    )
  }

  try {
    const outKey = OUTPUT_KEYS[index]
    const stats = await getStatistics({
      bbox,
      dateRange: [from, to],
      aggregationInterval: interval,
      evalscript: SCRIPTS[index],
      outputIds: [outKey, "dataMask"],
      collection: "sentinel-2-l2a",
      maxCloudCoverage: maxCC,
      resolutionMeters: resolution,
    })

    const points: TimeseriesPoint[] = stats.data.map((d) => {
      const band = d.outputs?.[outKey]?.bands?.B0?.stats
      return {
        date: d.interval.from.slice(0, 10),
        mean: band ? round(band.mean) : null,
        min: band ? round(band.min) : null,
        max: band ? round(band.max) : null,
        stDev: band ? round(band.stDev) : null,
        sampleCount: band?.sampleCount ?? 0,
      }
    })

    return NextResponse.json(
      { index, from, to, bbox, points },
      {
        headers: {
          "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
          "X-BasinPulse-Source": "Copernicus Sentinel-2 L2A via CDSE Statistical API",
        },
      },
    )
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error"
    return NextResponse.json({ error: message }, { status: 502 })
  }
}

function round(n: number, dp = 4): number {
  const f = 10 ** dp
  return Math.round(n * f) / f
}

function clampInt(v: string | null, min: number, max: number, fallback: number): number {
  if (!v) return fallback
  const n = Number.parseInt(v, 10)
  if (Number.isNaN(n)) return fallback
  return Math.max(min, Math.min(max, n))
}

function defaultFrom(): string {
  const d = new Date()
  d.setFullYear(d.getFullYear() - 2)
  return d.toISOString().slice(0, 10)
}
function defaultTo(): string {
  return new Date().toISOString().slice(0, 10)
}
