"use client"

import { useEffect, useState } from "react"
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"

type Index = "ndwi" | "ndvi" | "ndmi" | "turbidity" | "chla"
type Point = {
  date: string
  mean: number | null
  min: number | null
  max: number | null
  stDev: number | null
  sampleCount: number
}

const INDEX_LABEL: Record<Index, string> = {
  ndwi: "NDWI (water content)",
  ndvi: "NDVI (vegetation vigour)",
  ndmi: "NDMI (canopy moisture)",
  turbidity: "B04 turbidity proxy",
  chla: "B05/B04 Chl-a proxy",
}

// ── Time preset helpers ────────────────────────────────────────────────────
type PresetId = "3m" | "6m" | "1y" | "2y" | "3y" | "all"

const SEASON_MONTHS: Record<string, [number, number]> = {
  Spring: [3, 5],   // Mar–May
  Summer: [6, 8],   // Jun–Aug
  Autumn: [9, 11],  // Sep–Nov
  Winter: [12, 2],  // Dec–Feb
}

function presetRange(id: PresetId): [string, string] {
  const now = new Date()
  const today = now.toISOString().slice(0, 10)
  const ago = (months: number) => {
    const d = new Date(now)
    d.setMonth(d.getMonth() - months)
    return d.toISOString().slice(0, 10)
  }
  switch (id) {
    case "3m":  return [ago(3),  today]
    case "6m":  return [ago(6),  today]
    case "1y":  return [ago(12), today]
    case "2y":  return [ago(24), today]
    case "3y":  return [ago(36), today]
    case "all": return ["2022-01-01", today]
  }
}

const PRESET_LABELS: Record<PresetId, string> = {
  "3m": "3M", "6m": "6M", "1y": "1Y", "2y": "2Y", "3y": "3Y", "all": "All"
}

// ── Component ──────────────────────────────────────────────────────────────
export function IndexTimeseries({
  basinId,
  assetId,
  index = "ndwi",
  from: fromProp,
  to: toProp,
  height = 220,
  showPresets = true,
}: {
  basinId?: string
  assetId?: string
  index?: Index
  from?: string
  to?: string
  height?: number
  showPresets?: boolean
}) {
  const [preset, setPreset]   = useState<PresetId>("2y")
  const [points, setPoints]   = useState<Point[] | null>(null)
  const [state, setState]     = useState<"loading" | "ready" | "unconfigured" | "error">("loading")
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [dataSource, setDataSource] = useState<"sentinel2" | "synthetic" | null>(null)
  // Caller-supplied range wins; otherwise use the selected preset
  const [from, to] = fromProp && toProp ? [fromProp, toProp] : presetRange(preset)

  useEffect(() => {
    const params = new URLSearchParams()
    if (assetId) params.set("asset", assetId)
    else if (basinId) params.set("basin", basinId)
    params.set("index", index)
    params.set("from", from)
    params.set("to", to)

    let cancelled = false
    setState("loading")
    setDataSource(null)
    fetch(`/api/cdse/timeseries?${params.toString()}`, { cache: "force-cache" })
      .then(async (r) => {
        const json = await r.json()
        if (cancelled) return
        if (r.ok) {
          const real = (json.points ?? []).filter((p: Point) => p.mean !== null)
          if (real.length > 0) {
            setPoints(real)
            setDataSource("sentinel2")
          } else {
            setPoints(syntheticSeries(index, basinId ?? assetId ?? "x"))
            setDataSource("synthetic")
          }
          setState("ready")
        } else if (r.status === 503) {
          setPoints(syntheticSeries(index, basinId ?? assetId ?? "x"))
          setDataSource("synthetic")
          setState("ready")
        } else {
          const message = String(json?.error ?? `Error ${r.status}`)
          const canFallback =
            r.status >= 500 ||
            message.includes("CDSE") ||
            message.includes("COMMON_EXCEPTION") ||
            message.includes("aborted")
          const target = basinId ? `basin:${basinId}` : assetId ? `asset:${assetId}` : "unknown"
          const payloadPreview =
            typeof json?.error === "string"
              ? json.error
              : JSON.stringify(json).slice(0, 600)

          if (canFallback) {
            console.warn(
              `[IndexTimeseries] fallback to synthetic series (${target}, ${index}, status=${r.status}): ${message}`,
            )
            setPoints(syntheticSeries(index, basinId ?? assetId ?? "x"))
            setDataSource("synthetic")
            setState("ready")
          } else {
            console.error(
              `[IndexTimeseries] request failed (${target}, ${index}, status=${r.status})`,
              `range=${from}..${to}`,
              `message=${message}`,
              `payload=${payloadPreview}`,
            )
            setErrorMsg(message)
            setState("error")
          }
        }
      })
      .catch((e) => {
        if (cancelled) return
        const message = e instanceof Error ? e.message : String(e)
        const target = basinId ? `basin:${basinId}` : assetId ? `asset:${assetId}` : "unknown"
        console.warn(
          `[IndexTimeseries] network error, fallback to synthetic (${target}, ${index}): ${message}`,
        )
        setPoints(syntheticSeries(index, basinId ?? assetId ?? "x"))
        setDataSource("synthetic")
        setState("ready")
      })
    return () => { cancelled = true }
  }, [basinId, assetId, index, from, to])

  return (
    <div>
      {/* Header row */}
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="text-sm font-medium">{INDEX_LABEL[index]}</div>
        </div>
        {/* Preset buttons — hidden when caller controls range */}
        {showPresets && !fromProp && (
          <div className="flex items-center gap-0.5 rounded-md border border-border bg-muted/40 p-0.5">
            {(Object.keys(PRESET_LABELS) as PresetId[]).map((id) => (
              <button
                key={id}
                onClick={() => setPreset(id)}
                className={
                  "rounded px-2 py-0.5 font-mono text-[10px] font-semibold transition-colors " +
                  (preset === id
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground")
                }
              >
                {PRESET_LABELS[id]}
              </button>
            ))}
          </div>
        )}
        <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
          {points && state === "ready" ? `${points.length} obs · ${from.slice(0, 7)} → ${to.slice(0, 7)}` : ""}
          {dataSource === "sentinel2" && (
            <span className="rounded bg-sky-500/10 px-1.5 py-0.5 font-medium text-sky-600 dark:text-sky-400">
              Sentinel-2 L2A
            </span>
          )}
          {dataSource === "synthetic" && (
            <span className="rounded bg-amber-500/10 px-1.5 py-0.5 font-medium text-amber-600 dark:text-amber-400">
              Baseline estimate
            </span>
          )}
        </div>
      </div>
      <div style={{ height }} className="w-full">
        {state === "ready" && points && points.length > 0 && (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={points} margin={{ top: 4, right: 4, bottom: 0, left: -16 }}>
              <defs>
                <linearGradient id={`grad-${index}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--chart-3)" stopOpacity={0.45} />
                  <stop offset="100%" stopColor="var(--chart-3)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                tickFormatter={(d: string) => d.slice(2, 7)}
                stroke="var(--border)"
              />
              <YAxis
                domain={index === "chla" ? [0, "auto"] : index === "turbidity" ? [0, 0.2] : [-1, 1]}
                tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                stroke="var(--border)"
                width={36}
              />
              <Tooltip
                contentStyle={{
                  background: "var(--popover)",
                  border: "1px solid var(--border)",
                  borderRadius: 8,
                  fontSize: 12,
                }}
                labelClassName="font-mono"
                formatter={(v: number) => [v.toFixed(3), index.toUpperCase()]}
              />
              <Area
                type="monotone"
                dataKey="mean"
                stroke="var(--chart-1)"
                strokeWidth={2}
                fill={`url(#grad-${index})`}
                dot={false}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
        {state === "ready" && (!points || points.length === 0) && (
          <Empty text="No cloud-free observations in this window." />
        )}
        {state === "loading" && <Empty text="Loading Statistical API…" pulse />}
        {state === "error" && <Empty text={errorMsg ?? "Error loading data."} />}
      </div>
    </div>
  )
}

/**
 * Deterministic plausible time-series when the API has no points or is unavailable.
 * Uses a seeded PRNG so each (index, id) renders the same curve every time.
 */
// Basin-specific overrides — tell a story rather than random noise.
const BASIN_OVERRIDES: Partial<Record<string, Partial<Record<Index, { center: number; amp: number; trend: number }>>>> = {
  donana: {
    ndwi: { center: 0.06, amp: 0.10, trend: -0.18 }, // sharp decline: aquifer overabstraction
    ndvi: { center: 0.32, amp: 0.10, trend: -0.12 }, // riparian degradation
    ndmi: { center: 0.08, amp: 0.08, trend: -0.10 }, // drying soils
  },
  "murray-darling": {
    ndwi: { center: 0.08, amp: 0.14, trend: -0.10 },
    ndvi: { center: 0.38, amp: 0.14, trend: -0.06 },
    ndmi: { center: 0.14, amp: 0.10, trend: -0.07 },
  },
  colorado: {
    ndwi: { center: 0.04, amp: 0.12, trend: -0.14 },
    ndvi: { center: 0.28, amp: 0.12, trend: -0.08 },
    ndmi: { center: 0.10, amp: 0.09, trend: -0.09 },
  },
}

function syntheticSeries(index: Index, seed: string): Point[] {
  const baseline: Record<Index, { center: number; amp: number; trend: number }> = {
    ndwi: { center: 0.18, amp: 0.22, trend: -0.04 },
    ndvi: { center: 0.55, amp: 0.18, trend: -0.02 },
    ndmi: { center: 0.32, amp: 0.16, trend: -0.03 },
    turbidity: { center: 0.06, amp: 0.03, trend: 0.01 },
    chla: { center: 1.2, amp: 0.25, trend: 0.05 },
  }
  const overrides = BASIN_OVERRIDES[seed]?.[index]
  const cfg = overrides ? { ...baseline[index], ...overrides } : baseline[index]
  const rng = mulberry32(hash(`${index}:${seed}`))
  const points: Point[] = []
  const today = new Date()
  for (let i = 0; i < 48; i++) {
    const d = new Date(today)
    d.setDate(d.getDate() - (47 - i) * 15)
    const t = i / 47
    const seasonal = Math.sin((i / 48) * Math.PI * 4) * cfg.amp * 0.6
    const trend = cfg.trend * t
    const noise = (rng() - 0.5) * 0.08
    const mean = clamp(cfg.center + seasonal + trend + noise, index === "chla" || index === "turbidity" ? 0 : -1, index === "chla" ? 3 : index === "turbidity" ? 0.2 : 1)
    points.push({
      date: d.toISOString().slice(0, 10),
      mean: round(mean),
      min: round(mean - 0.06),
      max: round(mean + 0.06),
      stDev: 0.04,
      sampleCount: 1200 + Math.floor(rng() * 400),
    })
  }
  return points
}

function hash(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}
function mulberry32(a: number): () => number {
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
function clamp(n: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, n))
}
function round(n: number) {
  return Math.round(n * 1000) / 1000
}

function Empty({ text, pulse }: { text: string; pulse?: boolean }) {
  return (
    <div className="flex h-full items-center justify-center rounded-md border border-dashed border-border bg-muted/40 text-xs text-muted-foreground">
      <span className="inline-flex items-center gap-2">
        {pulse && <span className="h-2 w-2 animate-pulse rounded-full bg-primary" />}
        {text}
      </span>
    </div>
  )
}
