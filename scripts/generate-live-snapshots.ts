/**
 * bun generate:live-data [options]
 *
 * Pulls real CDSE satellite data for all basins and saves it statically so
 * the app never needs to hit live APIs during a demo or in production.
 *
 * What gets generated:
 *   data/live-snapshots/index.json          ← BHS scores (Statistical API, P30D, 2 yr)
 *   data/timeseries/{basin}/{index}.json    ← 5 indices × P30D, 2 yr (for TrendsPanel)
 *   data/scenes/{basin}.json               ← STAC scene list (for audit trail table)
 *   public/images/cdse/{basin}/{layer}.jpg  ← 4 image layers (Processing API, last 6 mo)
 *
 * Incremental by default — skips resources that are still fresh to conserve quota:
 *   • BHS scores:  skip if snapshot < 35 days old (recompute from cached inputs + fresh precip)
 *   • Timeseries:  skip if last point < 35 days old; otherwise fetch only new intervals and merge
 *   • Images:      skip if file < 30 days old
 *   • Scenes:      skip if file < 7 days old
 *
 * Force-refresh flags:
 *   --force              re-fetch everything
 *   --force-scores       re-fetch BHS Statistical API
 *   --force-timeseries   re-fetch all timeseries from full 2-yr range
 *   --force-images       re-fetch all Processing API imagery
 *   --force-scenes       re-fetch all STAC scene lists
 *
 * Requires CDSE_CLIENT_ID and CDSE_CLIENT_SECRET in env (or .env.local).
 */

import { mkdir, rename, writeFile, stat as fsStat, readFile } from "node:fs/promises"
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
import { computeBHS, compositeBHSTrend, getDemoInputs, type SatelliteInputs } from "../lib/score"
import {
  COMBINED_STATS_EVALSCRIPT,
  aggregateStatsToInputPair,
  statsToQualitySeries,
  buildHistoricalSubScores,
  METHODOLOGY_VERSION,
  type LiveScoreResponse,
  type SourceState,
} from "../lib/live-score"
import { getPrecipPercentile } from "../lib/open-meteo"

// ---------------------------------------------------------------------------
// CLI flags
// ---------------------------------------------------------------------------

const argv = process.argv.slice(2)
const FORCE_ALL        = argv.includes("--force") || argv.includes("--force-all")
const FORCE_SCORES     = FORCE_ALL || argv.includes("--force-scores")
const FORCE_TIMESERIES = FORCE_ALL || argv.includes("--force-timeseries")
const FORCE_IMAGES     = FORCE_ALL || argv.includes("--force-images")
const FORCE_SCENES     = FORCE_ALL || argv.includes("--force-scenes")

// ---------------------------------------------------------------------------
// Staleness thresholds (days)
// ---------------------------------------------------------------------------

const STALE = {
  scores:     35,  // one P30D interval — data only changes monthly
  timeseries: 35,  // same
  images:     30,  // monthly imagery refresh is enough
  scenes:      7,  // weekly scene-list refresh
}

// ---------------------------------------------------------------------------
// Aqueduct loader
// ---------------------------------------------------------------------------

type AqueductEntry = { score: number; wriRawValue: number; wriCategory: string; description: string }

async function loadAqueductScores(): Promise<Record<string, AqueductEntry>> {
  try {
    const raw = await readFile(join(root, "data", "aqueduct-scores.json"), "utf8")
    const data = JSON.parse(raw)
    const entries: Record<string, AqueductEntry> = {}
    for (const [k, v] of Object.entries(data)) {
      if (!k.startsWith("_")) entries[k] = v as AqueductEntry
    }
    return entries
  } catch {
    return {}
  }
}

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

/** Returns age in days, or Infinity if the file doesn't exist. */
async function fileAgeDays(path: string): Promise<number> {
  try {
    const s = await fsStat(path)
    return (Date.now() - s.mtimeMs) / 86_400_000
  } catch {
    return Infinity
  }
}

/** Reads the last date string from a cached timeseries file, or null. */
async function lastCachedDate(path: string): Promise<string | null> {
  try {
    const raw = await readFile(path, "utf8")
    const data = JSON.parse(raw)
    const points: Array<{ date: string }> = data.points ?? []
    return points.length > 0 ? points[points.length - 1].date : null
  } catch {
    return null
  }
}

/** Reads the existing snapshot inputs for a basin, or null. */
async function existingSnapshotInputs(basinId: string): Promise<{ inputs: SatelliteInputs; priorInputs: SatelliteInputs; sourceState: SourceState } | null> {
  try {
    const raw = await readFile(liveSnapshotsPath, "utf8")
    const file = JSON.parse(raw)
    const snap: LiveScoreResponse | undefined = (file.snapshots ?? []).find((s: LiveScoreResponse) => s.basinId === basinId)
    if (!snap) return null
    // For prior inputs we approximate with the same snapshot inputs;
    // trend will be stale but scores will be accurate.
    return {
      inputs: snap.inputs,
      priorInputs: snap.inputs,
      sourceState: snap.sourceStates.sentinel2,
    }
  } catch {
    return null
  }
}

async function atomicWrite(path: string, data: string): Promise<void> {
  await mkdir(dirname(path), { recursive: true })
  await writeFile(`${path}.tmp`, data, "utf8")
  await rename(`${path}.tmp`, path)
}

function toSubIndices(score: ComputedBHS, staticItems: SubIndex[], inputs?: SatelliteInputs): SubIndex[] {
  const existing = new Map(staticItems.map((item) => [item.key, item]))
  let withdrawalEntry = existing.get("withdrawal")
  if (inputs?.withdrawalScore != null && withdrawalEntry) {
    withdrawalEntry = { ...withdrawalEntry, score: Math.round(inputs.withdrawalScore) }
  }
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
    ...(withdrawalEntry ? [withdrawalEntry] : []),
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
  { id: "ndwi",      evalscript: STATS_EVALSCRIPT_NDWI,       outputKey: "ndwi" },
  { id: "ndvi",      evalscript: STATS_EVALSCRIPT_NDVI,       outputKey: "ndvi" },
  { id: "ndmi",      evalscript: STATS_EVALSCRIPT_NDMI,       outputKey: "ndmi" },
  { id: "turbidity", evalscript: STATS_EVALSCRIPT_TURBIDITY,  outputKey: "turbidity" },
  { id: "chla",      evalscript: STATS_EVALSCRIPT_CHLA_PROXY, outputKey: "chla" },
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
  skipped: string[]
}

async function fetchBasin(basinId: string): Promise<BasinResult> {
  const basin = getBasin(basinId)
  const demoInputs = getDemoInputs(basinId)
  const result: BasinResult = {
    basinId, snapshot: null, timeseriesOk: [], imagesOk: [],
    scenesOk: false, errors: [], skipped: [],
  }
  if (!basin || !demoInputs) {
    result.errors.push("Basin or demo inputs not found")
    return result
  }

  const computedAt = new Date().toISOString()
  const twoYr = twoYearRange()
  const imgRange = imageSnapshotRange()
  const partialFailures: string[] = []

  // ── 1. BHS score — Statistical API or reuse cached inputs ────────────────
  let cdseStats: StatsResponse | null = null
  let sentinel2State: SourceState
  let inputs = demoInputs
  let priorInputs = demoInputs

  const snapshotAge = await fileAgeDays(liveSnapshotsPath)
  const cachedInputs = !FORCE_SCORES && snapshotAge < STALE.scores
    ? await existingSnapshotInputs(basinId)
    : null

  if (cachedInputs) {
    inputs = cachedInputs.inputs
    priorInputs = cachedInputs.priorInputs
    sentinel2State = cachedInputs.sourceState
    const ageDays = Math.round(snapshotAge)
    console.log(`  [${basinId}] BHS stats… SKIP (cached ${ageDays}d old — will recompute with fresh precip)`)
    result.skipped.push("BHS stats")
  } else {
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
  }

  // ── 1b. Open-Meteo ERA5 precipitation percentile (always refreshed — free) ─
  let era5State: SourceState = {
    status: cdseStats ? "placeholder" : "demo",
    label: "ERA5 placeholder",
    detail: "Precipitation percentile uses baseline inputs until CDS/ERA5 integration is added.",
  }
  try {
    const [lat, lon] = [basin.center[1], basin.center[0]]
    const now = new Date()
    const priorRef = new Date(now)
    priorRef.setMonth(priorRef.getMonth() - 30)
    const [currentPrecip, priorPrecip] = await Promise.all([
      getPrecipPercentile(lat, lon, now),
      getPrecipPercentile(lat, lon, priorRef),
    ])
    inputs      = { ...inputs,      precipPercentile: currentPrecip }
    priorInputs = { ...priorInputs, precipPercentile: priorPrecip }
    era5State = {
      status: "live",
      label: "ERA5 via Open-Meteo",
      detail: `30-day precipitation vs 1991–2020 climatology: ${currentPrecip}th percentile (current), ${priorPrecip}th (prior ~30 months ago). Source: ECMWF ERA5 reanalysis via Open-Meteo Archive API.`,
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    partialFailures.push(`Open-Meteo: ${msg}`)
  }

  // ── 1c. WRI Aqueduct withdrawal scores (always loaded — local file) ───────
  const aqueductScores = await loadAqueductScores()
  const aqueductEntry  = aqueductScores[basinId]
  if (aqueductEntry) {
    inputs      = { ...inputs,      withdrawalScore: aqueductEntry.score }
    priorInputs = { ...priorInputs, withdrawalScore: aqueductEntry.score }
  }

  // ── 2. Timeseries — incremental: only fetch new intervals since last point ─
  const tsDir = join(timeseriesBase, basinId)
  await mkdir(tsDir, { recursive: true })

  for (const idx of TIMESERIES_INDICES) {
    const tsPath = join(tsDir, `${idx.id}.json`)

    if (!FORCE_TIMESERIES) {
      const lastDate = await lastCachedDate(tsPath)
      if (lastDate) {
        const daysSince = (Date.now() - new Date(lastDate).getTime()) / 86_400_000
        if (daysSince < STALE.timeseries) {
          console.log(`  [${basinId}] Timeseries ${idx.id}… SKIP (last point ${lastDate}, ${Math.round(daysSince)}d ago)`)
          result.timeseriesOk.push(idx.id)
          result.skipped.push(`timeseries/${idx.id}`)
          continue
        }
        // Only fetch the new intervals since the last cached date
        const fetchFrom = isoDate(new Date(new Date(lastDate).getTime() + 86_400_000))
        const fetchTo   = isoDate(new Date())
        await sleep(1_000)
        try {
          process.stdout.write(`  [${basinId}] Timeseries ${idx.id} (Δ ${fetchFrom}→${fetchTo})…`)
          const newStats = await getStatistics({
            bbox: basin.bbox,
            dateRange: [fetchFrom, fetchTo],
            aggregationInterval: "P30D",
            evalscript: idx.evalscript,
            outputIds: [idx.outputKey, "dataMask"],
            collection: "sentinel-2-l2a",
            maxCloudCoverage: 40,
            resolutionMeters: 500,
            timeoutMs: 120_000,
          })
          const newPoints = newStats.data.map((d) => {
            const band = d.outputs?.[idx.outputKey]?.bands?.B0?.stats
            return {
              date:        d.interval.from.slice(0, 10),
              mean:        band ? round4(band.mean)   : null,
              min:         band ? round4(band.min)    : null,
              max:         band ? round4(band.max)    : null,
              stDev:       band ? round4(band.stDev)  : null,
              sampleCount: band?.sampleCount ?? 0,
            }
          })
          // Load existing cache and merge (dedup by date, keep newest)
          const existingRaw  = await readFile(tsPath, "utf8").catch(() => null)
          const existingData = existingRaw ? JSON.parse(existingRaw) : { points: [] }
          const existingByDate = new Map<string, typeof newPoints[number]>(
            existingData.points.map((p: typeof newPoints[number]) => [p.date, p])
          )
          for (const p of newPoints) existingByDate.set(p.date, p)
          const merged = [...existingByDate.values()].sort((a, b) => a.date.localeCompare(b.date))

          // Trim to last 2 years
          const cutoff = isoDate(new Date(Date.now() - 2 * 365 * 86_400_000))
          const trimmed = merged.filter(p => p.date >= cutoff)

          const tsFile = {
            basinId,
            index: idx.id,
            generatedAt: computedAt,
            from: trimmed[0]?.date ?? fetchFrom,
            to:   trimmed[trimmed.length - 1]?.date ?? fetchTo,
            bbox: basin.bbox,
            points: trimmed,
          }
          await atomicWrite(tsPath, `${JSON.stringify(tsFile, null, 2)}\n`)
          result.timeseriesOk.push(idx.id)
          console.log(` OK (+${newPoints.length} new → ${trimmed.length} total)`)
          continue
        } catch (err) {
          const message = err instanceof Error ? err.message : String(err)
          console.log(` SKIPPED: ${message}`)
          result.errors.push(`timeseries/${idx.id}: ${message}`)
          continue
        }
      }
    }

    // Full fetch (no cache or --force-timeseries)
    await sleep(1_000)
    try {
      process.stdout.write(`  [${basinId}] Timeseries ${idx.id} (full 2yr)…`)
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
          date:        d.interval.from.slice(0, 10),
          mean:        band ? round4(band.mean)   : null,
          min:         band ? round4(band.min)    : null,
          max:         band ? round4(band.max)    : null,
          stDev:       band ? round4(band.stDev)  : null,
          sampleCount: band?.sampleCount ?? 0,
        }
      })
      const tsFile = {
        basinId, index: idx.id, generatedAt: computedAt,
        from: twoYr[0], to: twoYr[1], bbox: basin.bbox, points,
      }
      await atomicWrite(tsPath, `${JSON.stringify(tsFile, null, 2)}\n`)
      result.timeseriesOk.push(idx.id)
      console.log(` OK (${points.length} points)`)
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      console.log(` SKIPPED: ${message}`)
      result.errors.push(`timeseries/${idx.id}: ${message}`)
    }
  }

  // ── 3. Scenes — STAC catalogue (last 6 months) ──────────────────────────
  const scenesPath = join(scenesBase, `${basinId}.json`)
  const scenesAge  = await fileAgeDays(scenesPath)
  if (!FORCE_SCENES && scenesAge < STALE.scenes) {
    console.log(`  [${basinId}] Scenes… SKIP (${Math.round(scenesAge)}d old)`)
    result.scenesOk = true
    result.skipped.push("scenes")
  } else {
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
        cloudCover: typeof f.properties["eo:cloud_cover"] === "number"
          ? Number(f.properties["eo:cloud_cover"]).toFixed(1) : null,
        platform:   f.properties.platform ?? null,
        collection: f.collection,
        bbox:       f.bbox ?? null,
      }))
      const scenesFile = {
        basinId, generatedAt: computedAt,
        from: imgRange[0], to: imgRange[1],
        bbox: basin.bbox, count: scenes.length, scenes,
      }
      await atomicWrite(scenesPath, `${JSON.stringify(scenesFile, null, 2)}\n`)
      result.scenesOk = true
      console.log(` OK (${scenes.length} scenes)`)
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      console.log(` SKIPPED: ${message}`)
      result.errors.push(`scenes: ${message}`)
    }
  }

  // ── 4. Images — Processing API (4 layers, last 6 months) ────────────────
  const imgDir = join(imagesBase, basinId)
  await mkdir(imgDir, { recursive: true })

  for (const layer of IMAGE_LAYERS) {
    const imgPath = join(imgDir, `${layer.id}.jpg`)
    const imgAge  = await fileAgeDays(imgPath)
    if (!FORCE_IMAGES && imgAge < STALE.images) {
      console.log(`  [${basinId}] Image ${layer.id}… SKIP (${Math.round(imgAge)}d old)`)
      result.imagesOk.push(layer.id)
      result.skipped.push(`image/${layer.id}`)
      continue
    }
    await sleep(1_000)
    try {
      process.stdout.write(`  [${basinId}] Image ${layer.id}…`)
      const { bytes } = await processImage({
        bbox: basin.bbox, width: 900, height: 500,
        dateRange: imgRange, evalscript: layer.evalscript,
        maxCloudCoverage: 40, maxSceneCount: 8,
        format: "image/jpeg", timeoutMs: 120_000,
      })
      await writeFile(imgPath, Buffer.from(bytes))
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
  const qualitySeries      = cdseStats ? statsToQualitySeries(cdseStats)             : []
  const historicalSubScores = cdseStats ? buildHistoricalSubScores(cdseStats, demoInputs) : []

  result.snapshot = {
    basinId, score,
    headline: { score: score.bhs, status: score.status, trend: compositeBHSTrend(score) },
    subIndices: toSubIndices(score, basin.subIndices, inputs),
    inputs,
    sourceMode: cdseStats ? "live_cdse" : "demo_constants",
    sourceStates: {
      sentinel2: sentinel2State,
      era5: era5State,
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
        ? { status: "live",        label: "CDSE STAC",         detail: "Scene list pre-fetched and saved to data/scenes/." }
        : { status: "placeholder", label: "STAC unavailable",   detail: "Scenes could not be fetched during generation." },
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
        outputs: ["ndwi", "mndwi", "ndvi", "ndmi", "turbidity", "chla", "bare"],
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
if (FORCE_ALL) {
  console.log("Mode: FORCE ALL (re-fetching everything)")
} else {
  const forced = [
    FORCE_SCORES     && "--force-scores",
    FORCE_TIMESERIES && "--force-timeseries",
    FORCE_IMAGES     && "--force-images",
    FORCE_SCENES     && "--force-scenes",
  ].filter(Boolean)
  console.log(`Mode: incremental${forced.length ? ` + ${forced.join(" ")}` : ""} (skips fresh data to conserve quota)`)
  console.log(`  Stale thresholds: scores=${STALE.scores}d · timeseries=${STALE.timeseries}d · images=${STALE.images}d · scenes=${STALE.scenes}d`)
}
console.log(`Fetching data for ${BASINS.length} EU basins (sequentially to respect API quota)…\n`)

const snapshots: LiveScoreResponse[] = []
let timeseriesCount = 0
let imageCount = 0
let scenesCount = 0
let skippedCount = 0
const allErrors: string[] = []

for (const basin of BASINS) {
  console.log(`\n── ${basin.name} (${basin.id}) ──`)
  try {
    const r = await fetchBasin(basin.id)
    if (r.snapshot) snapshots.push(r.snapshot)
    timeseriesCount += r.timeseriesOk.length
    imageCount += r.imagesOk.length
    if (r.scenesOk) scenesCount++
    skippedCount += r.skipped.length
    for (const e of r.errors) allErrors.push(`[${r.basinId}] ${e}`)
  } catch (err) {
    allErrors.push(`[${basin.id}] Unexpected: ${err}`)
  }
  await sleep(2_000)
}

// Write live-snapshots/index.json
const outFile = { generatedAt, strategy: "live_cdse_static" as const, snapshots }
await atomicWrite(liveSnapshotsPath, `${JSON.stringify(outFile, null, 2)}\n`)

// Print summary
const sep = "─".repeat(60)
console.log(`\n${sep}`)
console.log(`BHS snapshots : ${snapshots.length} / ${BASINS.length}  → data/live-snapshots/index.json`)
console.log(`Timeseries    : ${timeseriesCount} / ${BASINS.length * TIMESERIES_INDICES.length}  → data/timeseries/{basin}/{index}.json`)
console.log(`Scenes        : ${scenesCount} / ${BASINS.length}   → data/scenes/{basin}.json`)
console.log(`Images        : ${imageCount} / ${BASINS.length * IMAGE_LAYERS.length}  → public/images/cdse/{basin}/{layer}.jpg`)
if (skippedCount > 0) console.log(`Skipped       : ${skippedCount} resource(s) (still fresh — use --force to override)`)
if (allErrors.length) {
  console.log(`\nPartial failures (${allErrors.length}):`)
  for (const e of allErrors) console.log(`  • ${e}`)
}
console.log(sep)
