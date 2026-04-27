/**
 * bun generate:live-data
 *
 * Pulls real CDSE satellite data for all basins and saves it statically so
 * the app never needs to hit live APIs during a demo or in production.
 *
 * What gets generated:
 *   data/live-snapshots/index.json          ← BHS scores (Statistical API, P30D, 2 yr)
 *   data/timeseries/{basin}/{index}.json    ← 5 indices × P15D, 2 yr (for TrendsPanel)
 *   data/scenes/{basin}.json               ← STAC scene list (for audit trail table)
 *   public/images/cdse/{basin}/{layer}.jpg  ← 4 image layers (Processing API, last 6 mo)
 *
 * Requires CDSE_CLIENT_ID and CDSE_CLIENT_SECRET in env (or .env.local).
 * ENABLE_LIVE_DATA is NOT required here — this script is the tool that creates
 * the static cache. Set ENABLE_LIVE_DATA=true only in app .env if you want
 * live calls at runtime.
 */

import { mkdir, rename, writeFile } from "node:fs/promises"
import { join, dirname } from "node:path"
import { fileURLToPath } from "node:url"

import { BASINS, getBasin } from "../lib/basins"
import type { SubIndex } from "../lib/basins"
import type { ComputedBHS } from "../lib/score"
import {
  getStatistics,
  processImage,
  searchStac,
  isCdseConfigured,
  EVALSCRIPT_TRUE_COLOR,
  EVALSCRIPT_NDWI,
  EVALSCRIPT_NDVI,
  EVALSCRIPT_MNDWI,
  STATS_EVALSCRIPT_NDWI,
  STATS_EVALSCRIPT_NDVI,
  STATS_EVALSCRIPT_NDMI,
  STATS_EVALSCRIPT_TURBIDITY,
  STATS_EVALSCRIPT_CHLA_PROXY,
  type StatsResponse,
  type BBox,
} from "../lib/cdse"
import { computeBHS, compositeBHSTrend, getDemoInputs } from "../lib/score"
import {
  COMBINED_STATS_EVALSCRIPT,
  aggregateStatsToInputPair,
  statsToQualitySeries,
  buildHistoricalSubScores,
  METHODOLOGY_VERSION,
  type LiveScoreResponse,
  type SourceState,
} from "../lib/live-score"

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10)
}

function twoYearRange(): [string, string] {
  const to = new Date()
  const from = new Date(to)
  from.setFullYear(from.getFullYear() - 2)
  return [isoDate(from), isoDate(to)]
}

function imageSnapshotRange(): [string, string] {
  const to = new Date()
  const from = new Date(to)
  from.setMonth(from.getMonth() - 1)
  return [isoDate(from), isoDate(to)]
}

async function atomicWrite(path: string, data: string): Promise<void> {
  await mkdir(dirname(path), { recursive: true })
  await writeFile(`${path}.tmp`, data, "utf8")
  await rename(`${path}.tmp`, path)
}

function toSubIndices(score: ComputedBHS, staticItems: SubIndex[]): SubIndex[] {
  const existing = new Map(staticItems.map((item) => [item.key, item]))
  return [
    {
      key: "quantity",
      label: existing.get("quantity")?.label ?? "Water quantity",
      score: score.quantity.score,
      trend: score.quantity.trend,
      description: score.quantity.inputs.join(" · "),
    },
    {
      key: "quality",
      label: existing.get("quality")?.label ?? "Water quality",
      score: score.quality.score,
      trend: score.quality.trend,
      description: score.quality.inputs.join(" · "),
    },
    {
      key: "habitat",
      label: existing.get("habitat")?.label ?? "Riparian habitat",
      score: score.habitat.score,
      trend: score.habitat.trend,
      description: score.habitat.inputs.join(" · "),
    },
    ...(existing.get("withdrawal") ? [existing.get("withdrawal")!] : []),
    ...(existing.get("regulatory") ? [existing.get("regulatory")!] : []),
  ]
}

// ---------------------------------------------------------------------------
// Paths
// ---------------------------------------------------------------------------

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const liveSnapshotsPath = join(root, "data", "live-snapshots", "index.json")
const timeseriesBase = join(root, "data", "timeseries")
const scenesBase = join(root, "data", "scenes")
const imagesBase = join(root, "public", "images", "cdse")

// ---------------------------------------------------------------------------
// Timeseries indices
// ---------------------------------------------------------------------------

type TimeseriesIndex = "ndwi" | "ndvi" | "ndmi" | "turbidity" | "chla"

const TIMESERIES_INDICES: Array<{ id: TimeseriesIndex; evalscript: string; outputKey: string }> = [
  { id: "ndwi",     evalscript: STATS_EVALSCRIPT_NDWI,       outputKey: "ndwi" },
  { id: "ndvi",     evalscript: STATS_EVALSCRIPT_NDVI,       outputKey: "ndvi" },
  { id: "ndmi",     evalscript: STATS_EVALSCRIPT_NDMI,       outputKey: "ndmi" },
  { id: "turbidity",evalscript: STATS_EVALSCRIPT_TURBIDITY,  outputKey: "turbidity" },
  { id: "chla",     evalscript: STATS_EVALSCRIPT_CHLA_PROXY, outputKey: "chla" },
]

// ---------------------------------------------------------------------------
// Image layers
// ---------------------------------------------------------------------------

const IMAGE_LAYERS = [
  { id: "true",  evalscript: EVALSCRIPT_TRUE_COLOR },
  { id: "ndwi",  evalscript: EVALSCRIPT_NDWI },
  { id: "ndvi",  evalscript: EVALSCRIPT_NDVI },
  { id: "mndwi", evalscript: EVALSCRIPT_MNDWI },
] as const

type LayerId = (typeof IMAGE_LAYERS)[number]["id"]

// ---------------------------------------------------------------------------
// Per-basin fetch
// ---------------------------------------------------------------------------

type BasinResult = {
  basinId: string
  snapshot: LiveScoreResponse | null
  timeseriesOk: TimeseriesIndex[]
  imagesOk: LayerId[]
  scenesOk: boolean
  errors: string[]
}

async function fetchBasin(basinId: string): Promise<BasinResult> {
  const basin = getBasin(basinId)
  const demoInputs = getDemoInputs(basinId)
  const result: BasinResult = {
    basinId,
    snapshot: null,
    timeseriesOk: [],
    imagesOk: [],
    scenesOk: false,
    errors: [],
  }
  if (!basin || !demoInputs) {
    result.errors.push("Basin or demo inputs not found")
    return result
  }

  const computedAt = new Date().toISOString()
  const twoYr = twoYearRange()
  const imgRange = imageSnapshotRange()
  const partialFailures: string[] = []

  // ── 1. BHS score — combined Statistical API (P30D, 2 yr) ────────────────
  let cdseStats: StatsResponse | null = null
  let sentinel2State: SourceState
  let inputs = demoInputs
  let priorInputs = demoInputs

  try {
    process.stdout.write(`  [${basinId}] BHS stats…`)
    cdseStats = await getStatistics({
      bbox: basin.bbox,
      dateRange: twoYr,
      aggregationInterval: "P30D",
      evalscript: COMBINED_STATS_EVALSCRIPT,
      outputIds: ["ndwi", "mndwi", "ndmi", "ndvi", "turbidity", "chla", "bare", "dataMask"],
      collection: "sentinel-2-l2a",
      maxCloudCoverage: 40,
      resolutionMeters: 1000,
      timeoutMs: 120_000,
    })
    const pair = aggregateStatsToInputPair(cdseStats, demoInputs)
    inputs = pair.current
    priorInputs = pair.prior
    console.log(` OK (${cdseStats.data.length} intervals)`)
    sentinel2State = {
      status: "live",
      label: "CDSE Statistical API",
      detail: `Sentinel-2 L2A — ${cdseStats.data.length}×P30D intervals over 2 years.`,
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.log(` FAILED: ${message}`)
    partialFailures.push(message)
    result.errors.push(`BHS stats: ${message}`)
    sentinel2State = {
      status: "error",
      label: "CDSE stats failed — fallback to demo inputs",
      detail: message,
    }
  }

  // ── 2. Timeseries — individual indices (P15D, 2 yr) ─────────────────────
  const tsDir = join(timeseriesBase, basinId)
  await mkdir(tsDir, { recursive: true })

  for (const idx of TIMESERIES_INDICES) {
    await sleep(1_000)
    try {
      process.stdout.write(`  [${basinId}] Timeseries ${idx.id}…`)
      const stats = await getStatistics({
        bbox: basin.bbox,
        dateRange: twoYr,
        aggregationInterval: "P30D",
        evalscript: idx.evalscript,
        outputIds: [idx.outputKey, "dataMask"],
        collection: "sentinel-2-l2a",
        maxCloudCoverage: 40,
        resolutionMeters: 500,
        timeoutMs: 120_000,
      })

      const points = stats.data.map((d) => {
        const band = d.outputs?.[idx.outputKey]?.bands?.B0?.stats
        return {
          date: d.interval.from.slice(0, 10),
          mean:        band ? round4(band.mean)   : null,
          min:         band ? round4(band.min)    : null,
          max:         band ? round4(band.max)    : null,
          stDev:       band ? round4(band.stDev)  : null,
          sampleCount: band?.sampleCount ?? 0,
        }
      })

      const tsFile = {
        basinId,
        index: idx.id,
        generatedAt: computedAt,
        from: twoYr[0],
        to: twoYr[1],
        bbox: basin.bbox,
        points,
      }
      await atomicWrite(
        join(tsDir, `${idx.id}.json`),
        `${JSON.stringify(tsFile, null, 2)}\n`,
      )
      result.timeseriesOk.push(idx.id)
      console.log(` OK (${points.length} points)`)
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      console.log(` SKIPPED: ${message}`)
      result.errors.push(`timeseries/${idx.id}: ${message}`)
    }
  }

  // ── 3. Scenes — STAC catalogue (last 6 months) ──────────────────────────
  try {
    process.stdout.write(`  [${basinId}] Scenes…`)
    const features = await searchStac({
      bbox: basin.bbox,
      dateRange: imgRange,
      collections: ["SENTINEL-2"],
      limit: 50,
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
    const scenesFile = {
      basinId,
      generatedAt: computedAt,
      from: imgRange[0],
      to: imgRange[1],
      bbox: basin.bbox,
      count: scenes.length,
      scenes,
    }
    await atomicWrite(
      join(scenesBase, `${basinId}.json`),
      `${JSON.stringify(scenesFile, null, 2)}\n`,
    )
    result.scenesOk = true
    console.log(` OK (${scenes.length} scenes)`)
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.log(` SKIPPED: ${message}`)
    result.errors.push(`scenes: ${message}`)
  }

  // ── 4. Images — Processing API (4 layers, last 6 months) ────────────────
  const imgDir = join(imagesBase, basinId)
  await mkdir(imgDir, { recursive: true })

  for (const layer of IMAGE_LAYERS) {
    await sleep(1_000)
    try {
      process.stdout.write(`  [${basinId}] Image ${layer.id}…`)
      const { bytes } = await processImage({
        bbox: basin.bbox,
        width: 900,
        height: 500,
        dateRange: imgRange,
        evalscript: layer.evalscript,
        maxCloudCoverage: 40,
        maxSceneCount: 8,
        format: "image/jpeg",
        timeoutMs: 120_000,
      })
      await writeFile(join(imgDir, `${layer.id}.jpg`), Buffer.from(bytes))
      result.imagesOk.push(layer.id)
      console.log(" OK")
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      console.log(` SKIPPED: ${message}`)
      result.errors.push(`image/${layer.id}: ${message}`)
    }
  }

  // ── 5. Build BHS snapshot ────────────────────────────────────────────────
  const score = computeBHS(inputs, "hackathon", { priorInputs })
  const qualitySeries = cdseStats ? statsToQualitySeries(cdseStats) : []
  const historicalSubScores = cdseStats ? buildHistoricalSubScores(cdseStats, demoInputs) : []

  result.snapshot = {
    basinId,
    score,
    headline: {
      score: score.bhs,
      status: score.status,
      trend: compositeBHSTrend(score),
    },
    subIndices: toSubIndices(score, basin.subIndices),
    inputs,
    sourceMode: cdseStats ? "live_cdse" : "demo_constants",
    sourceStates: {
      sentinel2: sentinel2State,
      era5: {
        status: "placeholder",
        label: "ERA5 placeholder",
        detail: "Precipitation percentile uses baseline inputs until CDS/ERA5 integration is added.",
      },
      sentinel1: {
        status: "placeholder",
        label: "Sentinel-1 placeholder",
        detail: "All-weather SAR contribution is not yet integrated.",
      },
      landCover: {
        status: cdseStats ? "partial" : "demo",
        label: "NDVI bare-fraction proxy",
        detail: "Full land-cover classification not live; habitat scoring uses Sentinel-2 NDVI bare-pixel fraction.",
      },
      riparianMask: {
        status: "placeholder",
        label: "Basin bbox proxy",
        detail: "Riparian mask geometry is not precomputed; NDVI habitat inputs use the basin bbox.",
      },
      galileo: {
        status: "static",
        label: "Static asset metadata",
        detail: "Galileo/EGNOS status comes from asset metadata only.",
      },
      stac: result.scenesOk
        ? { status: "live",    label: "CDSE STAC",         detail: "Scene list pre-fetched and saved to data/scenes/." }
        : { status: "placeholder", label: "STAC unavailable", detail: "Scenes could not be fetched during generation." },
    },
    provenance: {
      methodology: METHODOLOGY_VERSION,
      computedAt,
      bbox: basin.bbox,
      dateRange: twoYr,
      aggregationInterval: "P30D",
      resolutionMeters: 1000,
      evalscript: {
        id: "sentinel2-bhs-combined-v1",
        hash: "static-snapshot",
        outputs: ["ndwi", "mndwi", "ndmi", "ndvi", "turbidity", "chla", "bare"],
      },
      scenes: [],
    },
    alerts: [],
    qualitySeries,
    historicalSubScores,
    partialFailures,
    weights: { quantity: 0.45, habitat: 0.35, quality: 0.2 },
  }

  return result
}

function round4(n: number): number {
  return Math.round(n * 10_000) / 10_000
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

if (!isCdseConfigured()) {
  console.error(
    "ERROR: CDSE credentials are not configured.\n" +
    "Set CDSE_CLIENT_ID and CDSE_CLIENT_SECRET in your .env.local file.\n" +
    "Get credentials at: https://dataspace.copernicus.eu/\n",
  )
  process.exit(1)
}

const generatedAt = new Date().toISOString()
console.log(`BasinPulse live-data generator — ${generatedAt}`)
console.log(`Fetching data for ${BASINS.length} EU basins (sequentially to respect API quota)…\n`)

const snapshots: LiveScoreResponse[] = []
let timeseriesCount = 0
let imageCount = 0
let scenesCount = 0
const allErrors: string[] = []

for (const basin of BASINS) {
  console.log(`\n── ${basin.name} (${basin.id}) ──`)
  try {
    const r = await fetchBasin(basin.id)
    if (r.snapshot) snapshots.push(r.snapshot)
    timeseriesCount += r.timeseriesOk.length
    imageCount += r.imagesOk.length
    if (r.scenesOk) scenesCount++
    for (const e of r.errors) allErrors.push(`[${r.basinId}] ${e}`)
  } catch (err) {
    allErrors.push(`[${basin.id}] Unexpected: ${err}`)
  }
  // Brief pause between basins to let the API quota recover
  await sleep(2_000)
}

// Write live-snapshots/index.json
const outFile = {
  generatedAt,
  strategy: "live_cdse_static" as const,
  snapshots,
}
await atomicWrite(liveSnapshotsPath, `${JSON.stringify(outFile, null, 2)}\n`)

// Print summary
const sep = "─".repeat(60)
console.log(`\n${sep}`)
console.log(`BHS snapshots : ${snapshots.length} / ${BASINS.length}  → data/live-snapshots/index.json`)
console.log(`Timeseries    : ${timeseriesCount} / ${BASINS.length * TIMESERIES_INDICES.length}  → data/timeseries/{basin}/{index}.json`)
console.log(`Scenes        : ${scenesCount} / ${BASINS.length}   → data/scenes/{basin}.json`)
console.log(`Images        : ${imageCount} / ${BASINS.length * IMAGE_LAYERS.length}  → public/images/cdse/{basin}/{layer}.jpg`)
if (allErrors.length) {
  console.log(`\nPartial failures (${allErrors.length}):`)
  for (const e of allErrors) console.log(`  • ${e}`)
}
console.log(sep)
