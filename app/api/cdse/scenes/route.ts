import { NextResponse } from "next/server"
import { searchStac, type BBox } from "@/lib/cdse"
import { getAsset, getBasin } from "@/lib/basins"

export const runtime = "nodejs"
export const revalidate = 3600

/**
 * GET /api/cdse/scenes?asset=rotterdam-port&from=2024-01-01&to=2024-12-31
 * Lists matching Sentinel-2 STAC items for audit / traceability evidence.
 */
export async function GET(req: Request) {
  const url = new URL(req.url)
  const basinId = url.searchParams.get("basin")
  const assetId = url.searchParams.get("asset")
  const from = url.searchParams.get("from") ?? defaultFrom()
  const to = url.searchParams.get("to") ?? defaultTo()
  const limit = clampInt(url.searchParams.get("limit"), 1, 50, 12)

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

  try {
    const features = await searchStac({
      bbox,
      dateRange: [from, to],
      collections: ["SENTINEL-2"],
      limit,
    })

    const scenes = features.map((f) => ({
      id: f.id,
      datetime: f.properties.datetime,
      cloudCover:
        typeof f.properties["eo:cloud_cover"] === "number"
          ? Number(f.properties["eo:cloud_cover"]).toFixed(1)
          : null,
      platform: f.properties.platform ?? null,
      collection: f.collection,
      bbox: f.bbox ?? null,
    }))

    return NextResponse.json(
      { from, to, bbox, count: scenes.length, scenes },
      {
        headers: {
          "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
          "X-BasinPulse-Source": "CDSE STAC catalogue",
        },
      },
    )
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error"
    return NextResponse.json({ error: message, scenes: [] }, { status: 502 })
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
  d.setMonth(d.getMonth() - 6)
  return d.toISOString().slice(0, 10)
}
function defaultTo(): string {
  return new Date().toISOString().slice(0, 10)
}
