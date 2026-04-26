import { BASINS, getBasin, type SubIndex } from "@/lib/basins"
import {
  computeBHS,
  compositeBHSTrend,
  getDemoInputs,
  type ComputedBHS,
  type SatelliteInputs,
} from "@/lib/score"
import {
  METHODOLOGY_VERSION,
  type DerivedAlert,
  type LiveScoreResponse,
  type SourceState,
} from "@/lib/live-score"

export type ScoreSnapshot = LiveScoreResponse & {
  snapshot: {
    generatedAt: string
    strategy: "build_demo_constants"
    freshnessLabel: string
  }
}

export type ScoreSnapshotFile = {
  generatedAt: string
  strategy: "build_demo_constants"
  snapshots: ScoreSnapshot[]
}

const WEIGHTS = { quantity: 0.45, habitat: 0.35, quality: 0.2 } as const

export function buildAllScoreSnapshots(generatedAt = new Date().toISOString()): ScoreSnapshotFile {
  return {
    generatedAt,
    strategy: "build_demo_constants",
    snapshots: BASINS.map((basin) => buildScoreSnapshot(basin.id, generatedAt)).filter(
      (snapshot): snapshot is ScoreSnapshot => Boolean(snapshot),
    ),
  }
}

export function buildScoreSnapshot(
  basinId: string,
  generatedAt = new Date().toISOString(),
): ScoreSnapshot | null {
  const basin = getBasin(basinId)
  const inputs = getDemoInputs(basinId)
  if (!basin || !inputs) return null

  const score = computeBHS(inputs, "hackathon")
  const sourceStates = buildSnapshotSourceStates()
  const dateRange = defaultSnapshotRange(generatedAt)

  return {
    basinId,
    score,
    headline: {
      score: score.bhs,
      status: score.status,
      trend: compositeBHSTrend(score),
    },
    subIndices: toSubIndices(score, basin.subIndices),
    inputs,
    sourceMode: "demo_constants",
    sourceStates,
    provenance: {
      methodology: METHODOLOGY_VERSION,
      computedAt: generatedAt,
      bbox: basin.bbox,
      dateRange,
      aggregationInterval: "snapshot",
      resolutionMeters: 0,
      evalscript: {
        id: "build-demo-snapshot-v1",
        hash: shortHash(`${basinId}:${generatedAt}:${METHODOLOGY_VERSION}`),
        outputs: ["computed-bhs"],
      },
      scenes: [],
    },
    alerts: deriveSnapshotAlerts(basinId, inputs, score, generatedAt),
    qualitySeries: [],
    historicalSubScores: [],
    partialFailures: [],
    weights: WEIGHTS,
    snapshot: {
      generatedAt,
      strategy: "build_demo_constants",
      freshnessLabel: "Snapshot generated from build-time baseline reference inputs",
    },
  }
}

function buildSnapshotSourceStates(): ScoreSnapshot["sourceStates"] {
  const snapshotState: SourceState = {
    status: "demo",
    label: "Build snapshot",
    detail: "First-paint score loaded from prepared JSON. Use live refresh for current CDSE evidence.",
  }

  return {
    sentinel2: snapshotState,
    era5: {
      status: "demo",
      label: "ERA5 placeholder",
      detail: "Precipitation percentile uses baseline inputs in the build snapshot.",
    },
    sentinel1: {
      status: "placeholder",
      label: "Sentinel-1 placeholder",
      detail: "Sentinel-1 is not fetched for build snapshots.",
    },
    landCover: {
      status: "demo",
      label: "NDVI bare-fraction proxy",
      detail: "Full land-cover classification is not part of the build snapshot.",
    },
    riparianMask: {
      status: "placeholder",
      label: "Basin bbox proxy",
      detail: "Build snapshots do not include precomputed riparian masks.",
    },
    galileo: {
      status: "static",
      label: "Static asset metadata",
      detail: "Galileo/EGNOS state comes from asset metadata only.",
    },
    stac: {
      status: "placeholder",
      label: "STAC on demand",
      detail: "STAC scene provenance is fetched on demand and does not block first paint.",
    },
  }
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

function deriveSnapshotAlerts(
  basinId: string,
  inputs: SatelliteInputs,
  score: ComputedBHS,
  generatedAt: string,
): DerivedAlert[] {
  const date = generatedAt.slice(0, 10)
  const alerts: DerivedAlert[] = []

  if (score.quantity.score < 45 || inputs.ndwiMean < inputs.ndwiBaseline - 0.08) {
    alerts.push({
      id: `${basinId}-snapshot-quantity`,
      kind: "drought",
      severity: score.quantity.score < 35 ? "high" : "medium",
      title: "Snapshot surface-water deficit",
      summary: `Build snapshot quantity score ${score.quantity.score}/100.`,
      source: "Build-time score snapshot",
      date,
    })
  }

  if (score.quality.score < 55 || inputs.b05b04Ratio > 1.6 || inputs.b04Mean > 0.09) {
    alerts.push({
      id: `${basinId}-snapshot-quality`,
      kind: "pollution",
      severity: score.quality.score < 45 ? "high" : "medium",
      title: "Snapshot water-quality proxy elevated",
      summary: `Build snapshot quality score ${score.quality.score}/100.`,
      source: "Build-time score snapshot",
      date,
    })
  }

  if (score.habitat.score < 55 || inputs.barePixelFraction > 0.1) {
    alerts.push({
      id: `${basinId}-snapshot-habitat`,
      kind: "habitat",
      severity: score.habitat.score < 45 ? "high" : "medium",
      title: "Snapshot riparian habitat stress",
      summary: `Build snapshot habitat score ${score.habitat.score}/100.`,
      source: "Build-time score snapshot",
      date,
    })
  }

  return alerts
}

function defaultSnapshotRange(generatedAt: string): [string, string] {
  const to = new Date(generatedAt)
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
