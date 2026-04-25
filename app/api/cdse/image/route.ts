import { NextResponse } from "next/server"
import {
  EVALSCRIPT_NDVI,
  EVALSCRIPT_NDWI,
  EVALSCRIPT_TRUE_COLOR,
  EVALSCRIPT_MNDWI,
  isCdseConfigured,
  processImage,
  type BBox,
} from "@/lib/cdse"
import { getAsset, getBasin } from "@/lib/basins"

export const runtime = "nodejs"
// Cache identical image requests for an hour at the edge.
export const revalidate = 3600

type Layer = "true" | "ndwi" | "ndvi" | "mndwi"

const EVALSCRIPTS: Record<Layer, string> = {
  true: EVALSCRIPT_TRUE_COLOR,
  ndwi: EVALSCRIPT_NDWI,
  ndvi: EVALSCRIPT_NDVI,
  mndwi: EVALSCRIPT_MNDWI,
}

/**
 * GET /api/cdse/image?basin=rhine&layer=true&width=900&height=500&from=2024-06-01&to=2024-09-30
 * GET /api/cdse/image?asset=rotterdam-port&layer=ndwi
 *
 * Returns binary image bytes from the Sentinel Hub Processing API.
 * If CDSE credentials aren't configured, returns 503 with a JSON hint so the
 * client can render a graceful placeholder.
 */
export async function GET(req: Request) {
  const url = new URL(req.url)
  const basinId = url.searchParams.get("basin")
  const assetId = url.searchParams.get("asset")
  const layer = (url.searchParams.get("layer") ?? "true") as Layer
  const width = clampInt(url.searchParams.get("width"), 256, 1600, 900)
  const height = clampInt(url.searchParams.get("height"), 256, 1200, 500)
  const from = url.searchParams.get("from") ?? defaultFrom()
  const to = url.searchParams.get("to") ?? defaultTo()
  const maxCC = clampInt(url.searchParams.get("cc"), 0, 100, 30)

  if (!EVALSCRIPTS[layer]) {
    return NextResponse.json({ error: `Unknown layer "${layer}"` }, { status: 400 })
  }

  let bbox: BBox | undefined
  let label = ""
  if (assetId) {
    const a = getAsset(assetId)
    if (!a) return NextResponse.json({ error: "Asset not found" }, { status: 404 })
    bbox = a.bbox
    label = a.name
  } else if (basinId) {
    const b = getBasin(basinId)
    if (!b) return NextResponse.json({ error: "Basin not found" }, { status: 404 })
    bbox = b.bbox
    label = b.name
  } else {
    return NextResponse.json({ error: "Provide ?basin=<id> or ?asset=<id>" }, { status: 400 })
  }

  if (!isCdseConfigured()) {
    return NextResponse.json(
      {
        error: "CDSE credentials not configured",
        hint: "Set CDSE_CLIENT_ID and CDSE_CLIENT_SECRET in project env vars.",
        bbox,
        label,
      },
      { status: 503 },
    )
  }

  try {
    const { bytes, contentType } = await processImage({
      bbox,
      width,
      height,
      dateRange: [from, to],
      evalscript: EVALSCRIPTS[layer],
      maxCloudCoverage: maxCC,
      format: "image/jpeg",
    })

    return new Response(bytes, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
        "X-BasinPulse-Source": "Copernicus Sentinel-2 L2A via CDSE Processing API",
        "X-BasinPulse-BBox": bbox.join(","),
        "X-BasinPulse-Layer": layer,
      },
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error"
    const lower = message.toLowerCase()
    const transient = lower.includes("aborted") || lower.includes("timeout")
    return NextResponse.json(
      {
        error: message,
        transient,
      },
      { status: transient ? 504 : 502 },
    )
  }
}

function clampInt(v: string | null, min: number, max: number, fallback: number): number {
  if (!v) return fallback
  const n = Number.parseInt(v, 10)
  if (Number.isNaN(n)) return fallback
  return Math.max(min, Math.min(max, n))
}

function defaultFrom(): string {
  const d = new Date()
  d.setMonth(d.getMonth() - 3)
  return d.toISOString().slice(0, 10)
}
function defaultTo(): string {
  return new Date().toISOString().slice(0, 10)
}
