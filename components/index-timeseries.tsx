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

type Index = "ndwi" | "ndvi" | "ndmi"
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
}

export function IndexTimeseries({
  basinId,
  assetId,
  index = "ndwi",
  from,
  to,
  height = 220,
}: {
  basinId?: string
  assetId?: string
  index?: Index
  from?: string
  to?: string
  height?: number
}) {
  const [points, setPoints] = useState<Point[] | null>(null)
  const [state, setState] = useState<"loading" | "ready" | "unconfigured" | "error">("loading")
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  useEffect(() => {
    const params = new URLSearchParams()
    if (assetId) params.set("asset", assetId)
    else if (basinId) params.set("basin", basinId)
    params.set("index", index)
    if (from) params.set("from", from)
    if (to) params.set("to", to)

    let cancelled = false
    setState("loading")
    fetch(`/api/cdse/timeseries?${params.toString()}`, { cache: "force-cache" })
      .then(async (r) => {
        const json = await r.json()
        if (cancelled) return
        if (r.ok) {
          setPoints((json.points ?? []).filter((p: Point) => p.mean !== null))
          setState("ready")
        } else if (r.status === 503) {
          setState("unconfigured")
        } else {
          setErrorMsg(json?.error ?? `Error ${r.status}`)
          setState("error")
        }
      })
      .catch((e) => {
        if (cancelled) return
        setErrorMsg(e instanceof Error ? e.message : "Network error")
        setState("error")
      })
    return () => {
      cancelled = true
    }
  }, [basinId, assetId, index, from, to])

  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-3">
        <div className="text-sm font-medium">{INDEX_LABEL[index]}</div>
        <div className="text-[11px] text-muted-foreground">
          {points && state === "ready" ? `${points.length} obs` : ""}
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
                domain={[-1, 1]}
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
        {state === "unconfigured" && <Empty text="Add CDSE credentials to load live time-series." />}
        {state === "error" && <Empty text={errorMsg ?? "Error loading data."} />}
      </div>
    </div>
  )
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
