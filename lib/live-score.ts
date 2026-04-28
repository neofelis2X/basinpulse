import { unstable_cache } from "next/cache"
import {
  getStatistics,
  isLiveDataEnabled,
  searchStac,
  type BBox,
  type StatsResponse,
} from "@/lib/cdse"
import { getBasin, type RagStatus, type SubIndex } from "@/lib/basins"
import {
  computeBHS,
  compositeBHSTrend,
  getDemoInputs,
  type ComputedBHS,
  type SatelliteInputs,
} from "@/lib/score"
import { getPrecipPercentile } from "@/lib/open-meteo"

type AqueductEntry = {
  basinName: string
  wriRawValue: number
  wriCategory: string
  score: number
  description: string
}

let _aqueductCache: Record<string, AqueductEntry> | null = null
async function loadAqueductScores(): Promise<Record<string, AqueductEntry>> {
  if (_aqueductCache) return _aqueductCache
  try {
    const { readFile } = await import("node:fs/promises")
    const { join } = await import("node:path")
    const raw = await readFile(join(process.cwd(), "data", "aqueduct-scores.json"), "utf8")
    const data = JSON.parse(raw)
    // Strip metadata keys prefixed with "_"
    const entries: Record<string, AqueductEntry> = {}
    for (const [k, v] of Object.entries(data)) {
      if (!k.startsWith("_")) entries[k] = v as AqueductEntry
    }
    _aqueductCache = entries
    return entries
  } catch {
    return {}
  }
}

export const METHODOLOGY_VERSION = "bhs-v0.5.0"

export type SourceStateStatus =
  | "live"
  | "demo"
  | "placeholder"
  | "static"
  | "not_configured"
  | "partial"
  | "error"

export type SourceState = {
  status: SourceStateStatus
  label: string
  detail: string
}

export type LiveScoreMode = "live_cdse" | "demo_constants" | "partial"

/** End-user label for `sourceMode` (avoids surfacing the word "demo"). */
export function formatLiveScoreSourceLabel(mode: LiveScoreMode): string {
  switch (mode) {
    case "demo_constants":
      return "Baseline inputs"
    case "live_cdse":
      return "Live CDSE"
    case "partial":
      return "Partial live"
  }
}

export type ScoreProvenance = {
  methodology: string
  computedAt: string
  bbox: BBox
  dateRange: [string, string]
  aggregationInterval: string
  resolutionMeters: number
  evalscript: {
    id: string
    hash: string
    outputs: string[]
  }
  scenes: Array<{
    id: string
    datetime: string
    collection: string
    platform: string | null
    cloudCover: number | null
  }>
}

export type DerivedAlert = {
  id: string
  kind: "drought" | "flood" | "pollution" | "habitat" | "regulatory"
  severity: "low" | "medium" | "high"
  title: string
  summary: string
  source: string
  date: string
}

export type QualitySeriesPoint = {
  date: string
  turbidity: number | null
  chla: number | null
}

export type HistoricalSubScore = {
  date: string      // "YYYY-MM-DD" — interval start date
  quantity: number  // 0-100
  quality: number   // 0-100
  habitat: number   // 0-100
}

export type LiveScoreResponse = {
  basinId: string
  score: ComputedBHS
  headline: {
    score: number
    status: RagStatus
    trend: number
  }
  subIndices: SubIndex[]
  inputs: SatelliteInputs
  sourceMode: LiveScoreMode
  sourceStates: Record<
    | "sentinel2"
    | "era5"
    | "sentinel1"
    | "landCover"
    | "riparianMask"
    | "galileo"
    | "stac",
    SourceState
  >
  provenance: ScoreProvenance
  alerts: DerivedAlert[]
  qualitySeries: QualitySeriesPoint[]
  historicalSubScores: HistoricalSubScore[]
  partialFailures: string[]
  weights: { quantity: 0.45; habitat: 0.35; quality: 0.2 }
}

export const COMBINED_STATS_EVALSCRIPT = `//VERSION=3
function setup() {
  return {
    input: [{ bands: ["B03","B04","B05","B08","B11","dataMask"] }],
    output: [
      { id: "ndwi", bands: 1, sampleType: "FLOAT32" },
      { id: "mndwi", bands: 1, sampleType: "FLOAT32" },
      { id: "ndmi", bands: 1, sampleType: "FLOAT32" },
      { id: "ndvi", bands: 1, sampleType: "FLOAT32" },
      { id: "turbidity", bands: 1, sampleType: "FLOAT32" },
      { id: "chla", bands: 1, sampleType: "FLOAT32" },
      { id: "bare", bands: 1, sampleType: "FLOAT32" },
      { id: "dataMask", bands: 1 }
    ]
  };
}
function safeRatio(a, b) {
  return Math.abs(a + b) > 0.0001 ? (a - b) / (a + b) : 0;
}
function evaluatePixel(s) {
  const ndwi = safeRatio(s.B03, s.B08);
  const mndwi = safeRatio(s.B03, s.B11);
  const ndmi = safeRatio(s.B08, s.B11);
  const ndvi = safeRatio(s.B08, s.B04);
  const chla = s.B04 > 0.001 ? s.B05 / s.B04 : 0;
  return {
    ndwi: [ndwi],
    mndwi: [mndwi],
    ndmi: [ndmi],
    ndvi: [ndvi],
    turbidity: [s.B04],
    chla: [chla],
    bare: [ndvi < 0.2 ? 1 : 0],
    dataMask: [s.dataMask]
  };
}`

const EVALSCRIPT_ID = "sentinel2-bhs-combined-v1"
const EVALSCRIPT_HASH = shortHash(COMBINED_STATS_EVALSCRIPT)

type StatsOutputKey = "ndwi" | "mndwi" | "ndmi" | "ndvi" | "turbidity" | "chla" | "bare"

async function _computeLiveScore(basinId: string): Promise<LiveScoreResponse | null> {
  const basin = getBasin(basinId)
  const demoInputs = getDemoInputs(basinId)
  if (!basin || !demoInputs) return null

  const dateRange = defaultScoreRange()
  const aggregationInterval = "P30D"
  const resolutionMeters = 240
  const computedAt = new Date().toISOString()
  const partialFailures: string[] = []

  let sourceMode: LiveScoreMode = "demo_constants"
  let inputs: SatelliteInputs = demoInputs
  let priorInputs: SatelliteInputs | undefined
  let qualitySeries: QualitySeriesPoint[] = []
  let historicalSubScores: HistoricalSubScore[] = []
  // Hoisted so aggregateStatsToInputs, statsToQualitySeries, and buildHistoricalSubScores
  // can share the same API response inside the try block.
  let cdseStats: StatsResponse | null = null
  let sentinel2State: SourceState = {
    status: "not_configured",
    label: "Baseline inputs",
    detail: "Live data is disabled; BHS uses deterministic reference inputs.",
  }

  if (isLiveDataEnabled()) {
    try {
      cdseStats = await getStatistics({
        bbox: basin.bbox,
        dateRange,
        aggregationInterval,
        evalscript: COMBINED_STATS_EVALSCRIPT,
        outputIds: ["ndwi", "mndwi", "ndmi", "ndvi", "turbidity", "chla", "bare", "dataMask"],
        collection: "sentinel-2-l2a",
        maxCloudCoverage: 40,
        resolutionMeters,
      })
      ;({ current: inputs, prior: priorInputs } = aggregateStatsToInputPair(cdseStats, demoInputs))
      qualitySeries = statsToQualitySeries(cdseStats)
      historicalSubScores = buildHistoricalSubScores(cdseStats, demoInputs)
      sourceMode = "live_cdse"
      sentinel2State = {
        status: "live",
        label: "Live CDSE",
        detail: "Sentinel-2 L2A Statistical API outputs drive NDWI, MNDWI, NDMI, NDVI, turbidity, Chl-a proxy, and bare-fraction inputs.",
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown CDSE Statistical API error"
      partialFailures.push(message)
      sourceMode = "partial"
      sentinel2State = {
        status: "error",
        label: "CDSE partial failure",
        detail: `Fell back to reference inputs for BHS after Statistical API failure: ${message}`,
      }
    }
  }

  // ── Open-Meteo ERA5 precipitation percentile ─────────────────────────────
  // Fetches the 30-day precipitation percentile vs 1991–2020 climatology.
  // Two reference dates: "now" for current inputs, "~30 months ago" for prior.
  let era5State: SourceState = {
    status: sourceMode === "live_cdse" ? "placeholder" : "demo",
    label: "ERA5 placeholder",
    detail: "Precipitation percentile uses baseline inputs until a CDS/ERA5 integration is added.",
  }
  try {
    const [lat, lon] = [basin.center[1], basin.center[0]]
    const now = new Date()
    const priorRef = new Date(now)
    priorRef.setMonth(priorRef.getMonth() - 30)

    const [currentPrecip, priorPrecip] = await Promise.all([
      getPrecipPercentile(lat, lon, now),
      priorInputs !== undefined ? getPrecipPercentile(lat, lon, priorRef) : Promise.resolve(50),
    ])

    inputs = { ...inputs, precipPercentile: currentPrecip }
    if (priorInputs !== undefined) {
      priorInputs = { ...priorInputs, precipPercentile: priorPrecip }
    }
    era5State = {
      status: "live",
      label: "ERA5 via Open-Meteo",
      detail: `30-day precipitation vs 1991–2020 climatology: ${currentPrecip}th percentile (current). Source: ECMWF ERA5 reanalysis via Open-Meteo Archive API.`,
    }
  } catch {
    // Keep baseline precipPercentile; era5State remains placeholder/demo
  }

  // ── WRI Aqueduct 4.0 withdrawal score ───────────────────────────────────
  const aqueductScores = await loadAqueductScores()
  const aqueductEntry = aqueductScores[basinId]
  if (aqueductEntry) {
    inputs = { ...inputs, withdrawalScore: aqueductEntry.score }
    if (priorInputs !== undefined) {
      priorInputs = { ...priorInputs, withdrawalScore: aqueductEntry.score }
    }
  }

  const scenes = await loadScenes(basin.bbox, dateRange, partialFailures)
  const score = computeBHS(inputs, "hackathon", { priorInputs })
  const subIndices = toSubIndices(score, basin.subIndices, inputs)
  const headline = {
    score: score.bhs,
    status: score.status,
    trend: compositeBHSTrend(score),
  }

  return {
    basinId,
    score,
    headline,
    subIndices,
    inputs,
    sourceMode,
    sourceStates: {
      sentinel2: sentinel2State,
      era5: era5State,
      sentinel1: {
        status: "placeholder",
        label: "Sentinel-1 placeholder",
        detail: "All-weather SAR contribution is represented as a future source state; no Sentinel-1 request is made.",
      },
      landCover: {
        status: sourceMode === "live_cdse" ? "partial" : "demo",
        label: "NDVI bare-fraction proxy",
        detail: "Full land-cover classification is not live yet; current habitat scoring uses Sentinel-2 NDVI bare-pixel fraction as a proxy.",
      },
      riparianMask: {
        status: "placeholder",
        label: "Basin bbox proxy",
        detail: "Riparian mask geometry is not precomputed; NDVI habitat inputs use the current basin bbox.",
      },
      galileo: {
        status: "static",
        label: "Static asset metadata",
        detail: "Galileo/EGNOS status comes from asset metadata only; no positioning service is queried.",
      },
      stac: scenes.length > 0
        ? {
            status: "live",
            label: "CDSE STAC",
            detail: "Recent Sentinel-2 scene IDs are attached for provenance.",
          }
        : {
            status: "partial",
            label: "STAC unavailable or empty",
            detail: "No scene IDs were attached to this score response.",
          },
    },
    provenance: {
      methodology: METHODOLOGY_VERSION,
      computedAt,
      bbox: basin.bbox,
      dateRange,
      aggregationInterval,
      resolutionMeters,
      evalscript: {
        id: EVALSCRIPT_ID,
        hash: EVALSCRIPT_HASH,
        outputs: ["ndwi", "mndwi", "ndmi", "ndvi", "turbidity", "chla", "bare"],
      },
      scenes,
    },
    alerts: deriveAlerts(basinId, inputs, score, computedAt),
    qualitySeries,
    historicalSubScores,
    partialFailures,
    weights: { quantity: 0.45, habitat: 0.35, quality: 0.2 },
  }
}

export const getLiveScoreForBasin = unstable_cache(
  _computeLiveScore,
  ["live-score-v1"],
  { revalidate: 3600 },
)

/** Early vs recent ~6×30d windows over the stats series; trends = sub-score Δ (recent − early). */
export function aggregateStatsToInputPair(
  stats: StatsResponse,
  fallback: SatelliteInputs,
): { current: SatelliteInputs; prior: SatelliteInputs } {
  const ndwiBaseline = averageOutput(stats, "ndwi") ?? fallback.ndwiBaseline
  const ndviRecent = averageOutput(stats, "ndvi", { lastIntervals: 6 }) ?? fallback.ndviRiparianMean
  const ndviOld = averageOutput(stats, "ndvi", { firstIntervals: 6 }) ?? ndviRecent
  const rawWindowDelta = round4(ndviRecent - ndviOld)
  const ndviDelta3yr = seasonalNdviDeltaFromStats(stats, rawWindowDelta)

  const current = statsSliceToInputs(stats, fallback, { lastIntervals: 6 }, ndwiBaseline, ndviDelta3yr)
  const prior = statsSliceToInputs(stats, fallback, { firstIntervals: 6 }, ndwiBaseline, 0)

  return { current, prior }
}

/** UTC calendar month (0–11) and year from interval start. */
function intervalUtcMonthYear(fromIso: string): { y: number; m: number } {
  const d = new Date(fromIso)
  return { y: d.getUTCFullYear(), m: d.getUTCMonth() }
}

/**
 * Seasonal NDVI anomaly: mean NDVI in the latest calendar month present in the series
 * minus the mean NDVI for that same month in all earlier years (within the stats range).
 * Avoids comparing e.g. winter vs summer when the raw series uses first vs last six P30D buckets.
 * Falls back to `rawWindowDelta` (recent 6 − first 6 intervals) when there is not enough
 * same-month history.
 */
function seasonalNdviDeltaFromStats(stats: StatsResponse, rawWindowDelta: number): number {
  const rows = stats.data.filter((row) => readMean(row, "ndvi") !== null)
  if (rows.length < 4) return rawWindowDelta

  const sorted = [...rows].sort((a, b) => a.interval.from.localeCompare(b.interval.from))
  const last = sorted[sorted.length - 1]
  const { y: yEnd, m: mEnd } = intervalUtcMonthYear(last.interval.from)

  const currents: number[] = []
  const priors: number[] = []
  for (const row of sorted) {
    const { y, m } = intervalUtcMonthYear(row.interval.from)
    if (m !== mEnd) continue
    const v = readMean(row, "ndvi")
    if (v === null || !Number.isFinite(v)) continue
    if (y === yEnd) currents.push(v)
    else if (y < yEnd) priors.push(v)
  }

  if (currents.length === 0 || priors.length === 0) return rawWindowDelta

  const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length
  return round4(mean(currents) - mean(priors))
}

function statsSliceToInputs(
  stats: StatsResponse,
  fallback: SatelliteInputs,
  intervalOpts: { firstIntervals?: number; lastIntervals?: number },
  ndwiBaseline: number,
  ndviDelta3yr: number,
): SatelliteInputs {
  const ndwiMean = averageOutput(stats, "ndwi", intervalOpts) ?? fallback.ndwiMean
  const ndmiMean = averageOutput(stats, "ndmi", intervalOpts) ?? fallback.ndmiMean
  const b04Mean = averageOutput(stats, "turbidity", intervalOpts) ?? fallback.b04Mean
  const b05b04Ratio = averageOutput(stats, "chla", intervalOpts) ?? fallback.b05b04Ratio
  const ndvi = averageOutput(stats, "ndvi", intervalOpts) ?? fallback.ndviRiparianMean
  const mndwi = averageOutput(stats, "mndwi", intervalOpts) ?? ndwiMean
  const barePixelFraction = averageOutput(stats, "bare", intervalOpts) ?? fallback.barePixelFraction

  return {
    ...fallback,
    ndwiMean: round4(ndwiMean),
    ndwiBaseline: round4(ndwiBaseline),
    ndmiMean: round4(ndmiMean),
    b04Mean: round4(b04Mean),
    b05b04Ratio: round4(b05b04Ratio),
    ndwiMndwiDiff: round4(Math.abs(ndwiMean - mndwi)),
    ndviRiparianMean: round4(ndvi),
    ndviDelta3yr,
    barePixelFraction: round4(barePixelFraction),
  }
}

function averageOutput(
  stats: StatsResponse,
  key: StatsOutputKey,
  opts: { firstIntervals?: number; lastIntervals?: number } = {},
): number | null {
  let rows = stats.data
  if (opts.firstIntervals) rows = rows.slice(0, opts.firstIntervals)
  if (opts.lastIntervals) rows = rows.slice(-opts.lastIntervals)

  let weightedTotal = 0
  let samples = 0
  for (const row of rows) {
    const band = row.outputs?.[key]?.bands?.B0?.stats
    if (!band || !Number.isFinite(band.mean) || band.sampleCount <= 0) continue
    weightedTotal += band.mean * band.sampleCount
    samples += band.sampleCount
  }
  return samples > 0 ? weightedTotal / samples : null
}

export function statsToQualitySeries(stats: StatsResponse): QualitySeriesPoint[] {
  return stats.data.map((row) => ({
    date: row.interval.from.slice(0, 10),
    turbidity: readMean(row, "turbidity"),
    chla: readMean(row, "chla"),
  }))
}

function readMean(row: StatsResponse["data"][number], key: StatsOutputKey): number | null {
  const band = row.outputs?.[key]?.bands?.B0?.stats
  return band && Number.isFinite(band.mean) ? round4(band.mean) : null
}

function inputsForInterval(
  row: StatsResponse["data"][number],
  fallback: SatelliteInputs,
): SatelliteInputs {
  const ndwi  = readMean(row, "ndwi")   ?? fallback.ndwiMean
  const mndwi = readMean(row, "mndwi")  ?? ndwi
  const ndmi  = readMean(row, "ndmi")   ?? fallback.ndmiMean
  const ndvi  = readMean(row, "ndvi")   ?? fallback.ndviRiparianMean
  const b04   = readMean(row, "turbidity") ?? fallback.b04Mean
  const chla  = readMean(row, "chla")   ?? fallback.b05b04Ratio
  const bare  = readMean(row, "bare")   ?? fallback.barePixelFraction
  return {
    ...fallback,
    ndwiMean:          round4(ndwi),
    ndwiBaseline:      fallback.ndwiBaseline,
    ndmiMean:          round4(ndmi),
    b04Mean:           round4(b04),
    b05b04Ratio:       round4(chla),
    ndwiMndwiDiff:     round4(Math.abs(ndwi - mndwi)),
    ndviRiparianMean:  round4(ndvi),
    // Cannot compute a 3-year delta from a single 30d interval — carry forward
    // the cross-interval baseline from aggregateStatsToInputs or the fallback.
    ndviDelta3yr:      fallback.ndviDelta3yr,
    barePixelFraction: round4(bare),
  }
}

export function buildHistoricalSubScores(
  stats: StatsResponse,
  fallback: SatelliteInputs,
): HistoricalSubScore[] {
  return stats.data
    .filter(row => readMean(row, "ndwi") !== null)
    .map(row => {
      const inputs = inputsForInterval(row, fallback)
      const bhs = computeBHS(inputs, "hackathon")
      return {
        date:     row.interval.from.slice(0, 10),
        quantity: bhs.quantity.score,
        quality:  bhs.quality.score,
        habitat:  bhs.habitat.score,
      }
    })
}

function toSubIndices(score: ComputedBHS, staticItems: SubIndex[], inputs?: SatelliteInputs): SubIndex[] {
  const existing = new Map(staticItems.map((item) => [item.key, item]))
  const computed: SubIndex[] = [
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
  ]

  // Use WRI Aqueduct-derived withdrawal score when available (inputs.withdrawalScore set),
  // otherwise fall through to static basin definition.
  let withdrawalEntry = existing.get("withdrawal")
  if (inputs?.withdrawalScore != null && withdrawalEntry) {
    withdrawalEntry = {
      ...withdrawalEntry,
      score: Math.round(inputs.withdrawalScore),
      description: existing.get("withdrawal")?.description ?? "",
    }
  }

  return [
    ...computed,
    ...(withdrawalEntry ? [withdrawalEntry] : []),
    ...(existing.get("regulatory") ? [existing.get("regulatory")!] : []),
  ]
}

function deriveAlerts(
  basinId: string,
  inputs: SatelliteInputs,
  score: ComputedBHS,
  computedAt: string,
): DerivedAlert[] {
  const date = computedAt.slice(0, 10)
  const alerts: DerivedAlert[] = []

  if (score.quantity.score < 45 || inputs.ndwiMean < inputs.ndwiBaseline - 0.08) {
    alerts.push({
      id: `${basinId}-quantity`,
      kind: "drought",
      severity: score.quantity.score < 35 ? "high" : "medium",
      title: "Surface-water deficit",
      summary: `Quantity score ${score.quantity.score}/100 with NDWI ${inputs.ndwiMean.toFixed(3)} vs baseline ${inputs.ndwiBaseline.toFixed(3)}.`,
      source: "Computed BHS quantity inputs",
      date,
    })
  }

  if (score.quality.score < 55 || inputs.b05b04Ratio > 1.6 || inputs.b04Mean > 0.09) {
    alerts.push({
      id: `${basinId}-quality`,
      kind: "pollution",
      severity: score.quality.score < 45 ? "high" : "medium",
      title: "Water-quality proxy elevated",
      summary: `Quality score ${score.quality.score}/100; turbidity B04 ${inputs.b04Mean.toFixed(3)}, Chl-a proxy ${inputs.b05b04Ratio.toFixed(2)}.`,
      source: "Computed BHS quality inputs",
      date,
    })
  }

  if (score.habitat.score < 55 || inputs.barePixelFraction > 0.1) {
    alerts.push({
      id: `${basinId}-habitat`,
      kind: "habitat",
      severity: score.habitat.score < 45 ? "high" : "medium",
      title: "Riparian habitat stress",
      summary: `Habitat score ${score.habitat.score}/100 with ${(inputs.barePixelFraction * 100).toFixed(1)}% bare-pixel proxy.`,
      source: "Computed BHS habitat inputs",
      date,
    })
  }

  return alerts
}

async function loadScenes(
  bbox: BBox,
  dateRange: [string, string],
  partialFailures: string[],
): Promise<ScoreProvenance["scenes"]> {
  try {
    const scenes = await searchStac({
      bbox,
      dateRange,
      collections: ["SENTINEL-2"],
      limit: 8,
    })
    return scenes.map((scene) => ({
      id: scene.id,
      datetime: scene.properties.datetime,
      collection: scene.collection,
      platform: typeof scene.properties.platform === "string" ? scene.properties.platform : null,
      cloudCover:
        typeof scene.properties["eo:cloud_cover"] === "number"
          ? scene.properties["eo:cloud_cover"]
          : null,
    }))
  } catch (err) {
    partialFailures.push(err instanceof Error ? err.message : "Unknown STAC error")
    return []
  }
}

function defaultScoreRange(): [string, string] {
  const to = new Date()
  const from = new Date(to)
  from.setFullYear(from.getFullYear() - 3)
  return [from.toISOString().slice(0, 10), to.toISOString().slice(0, 10)]
}

function shortHash(value: string): string {
  let h = 2166136261
  for (let i = 0; i < value.length; i++) {
    h ^= value.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return (h >>> 0).toString(16).padStart(8, "0")
}

function round4(n: number): number {
  return Math.round(n * 10_000) / 10_000
}
