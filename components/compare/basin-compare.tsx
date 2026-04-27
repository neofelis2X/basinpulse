"use client"

import { getBasin } from "@/lib/basins"
import type { LiveScoreResponse } from "@/lib/live-score"
import { RagPill } from "@/components/rag-pill"
import { DataStateBadge } from "@/components/data-state-badge"
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  ResponsiveContainer,
  Legend,
  Tooltip,
} from "recharts"
import { ArrowDown, ArrowUp, Minus } from "lucide-react"

const RADAR_COLORS = [
  { stroke: "var(--rag-red)", fill: "var(--rag-red)", fillOpacity: 0.15 },
  { stroke: "var(--rag-amber)", fill: "var(--rag-amber)", fillOpacity: 0.12 },
] as const

function primaryExposureSummary(basin: NonNullable<ReturnType<typeof getBasin>>): string {
  const ag = basin.assets.filter((a) => a.type === "agriculture")
  if (ag.length) return ag.map((a) => a.name).slice(0, 2).join(" · ")
  if (basin.assets[0]) return basin.assets[0].name
  return "—"
}

type BasinCompareProps = {
  basinIds: [string, string]
  scores?: LiveScoreResponse[]
}

export function BasinCompare({ basinIds, scores = [] }: BasinCompareProps) {
  const byBasin = new Map(scores.map((score) => [score.basinId, score]))
  const basins = basinIds
    .map((id) => {
      const basin = getBasin(id)
      if (!basin) return null
      const score = byBasin.get(id)
      return {
        ...basin,
        score: score?.headline.score ?? basin.score,
        status: score?.headline.status ?? basin.status,
        trend: score?.headline.trend ?? basin.trend,
        subIndices: score?.subIndices ?? basin.subIndices,
        sourceState: score?.sourceStates.sentinel2,
      }
    })
    .filter((b): b is NonNullable<typeof b> => b !== null)

  if (basins.length < 2) {
    return (
      <p className="text-sm text-muted-foreground">
        Two valid basins are required for comparison.
      </p>
    )
  }

  const [left, right] = basins

  const radarData = ["quantity", "quality", "habitat"].map((key) => {
    const label = key.charAt(0).toUpperCase() + key.slice(1)
    const row: Record<string, string | number> = { dimension: label }
    basins.forEach((b) => {
      const si = b.subIndices.find((s) => s.key === key)
      row[b.id] = si?.score ?? 0
    })
    return row
  })

  return (
    <div className="flex flex-col gap-10">
      <div className="grid gap-4 md:grid-cols-2">
        {basins.map((b) => (
          <div
            key={b.id}
            className="flex flex-col gap-4 rounded-xl border border-border bg-card p-6"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-medium uppercase tracking-[0.15em] text-muted-foreground">
                  {b.region}
                </div>
                <h2 className="mt-1 text-xl font-semibold tracking-tight">{b.name}</h2>
                <div className="mt-0.5 text-xs text-muted-foreground">
                  {b.countries.join(", ")} · {b.areaKm2.toLocaleString()} km²
                </div>
              </div>
              <div className="flex flex-col items-end gap-1">
                <RagPill status={b.status} />
                {b.sourceState && <DataStateBadge state={b.sourceState} />}
              </div>
            </div>

            <div className="flex items-end gap-3">
              <span className="text-5xl font-semibold tracking-tight tabular-nums">
                {b.score}
              </span>
              <TrendBadge value={b.trend} />
            </div>

            <div className="grid grid-cols-3 gap-2">
              {b.subIndices.slice(0, 3).map((si) => (
                <div key={si.key} className="rounded-lg border border-border bg-muted/30 p-3">
                  <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
                    {si.label.split(" ")[0]}
                  </div>
                  <div className="mt-1 flex items-baseline gap-1.5">
                    <span className="text-xl font-semibold tabular-nums">{si.score}</span>
                    <TrendBadge value={si.trend} tiny />
                  </div>
                  <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${si.score}%`,
                        background:
                          si.score >= 70
                            ? "var(--rag-green)"
                            : si.score >= 45
                              ? "var(--rag-amber)"
                              : "var(--rag-red)",
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {b.signals[0] && (
              <div className="rounded-lg border border-border bg-muted/20 px-3 py-2 text-xs text-muted-foreground">
                <span className="font-medium text-foreground">Latest signal: </span>
                {b.signals[0].summary}
              </div>
            )}

            <div className="flex flex-wrap gap-1.5">
              {b.assets[0]?.frameworks.map((f) => (
                <span
                  key={f}
                  className="rounded border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-primary"
                >
                  {f}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-border bg-card p-6">
        <h3 className="mb-1 text-sm font-semibold">Satellite sub-score radar</h3>
        <p className="mb-6 text-xs text-muted-foreground">
          Quantity · Quality · Habitat — derived from Copernicus Sentinel-2 L2A imagery (CDSE Statistical API).
          Quantity includes ERA5 precipitation percentile via Open-Meteo. Lower scores indicate greater stress.
        </p>
        <ResponsiveContainer width="100%" height={320}>
          <RadarChart data={radarData} margin={{ top: 10, right: 30, bottom: 10, left: 30 }}>
            <PolarGrid stroke="hsl(var(--border))" />
            <PolarAngleAxis
              dataKey="dimension"
              tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
            />
            {basins.map((b, i) => {
              const c = RADAR_COLORS[i] ?? RADAR_COLORS[0]
              return (
                <Radar
                  key={b.id}
                  name={b.name}
                  dataKey={b.id}
                  stroke={c.stroke}
                  fill={c.fill}
                  fillOpacity={c.fillOpacity}
                  strokeWidth={2}
                />
              )
            })}
            <Legend
              wrapperStyle={{ fontSize: 12, color: "hsl(var(--muted-foreground))" }}
            />
            <Tooltip
              contentStyle={{
                background: "hsl(var(--card))",
                border: "1px solid hsl(var(--border))",
                borderRadius: 8,
                fontSize: 12,
              }}
            />
          </RadarChart>
        </ResponsiveContainer>
      </div>

      <div className="min-w-0 overflow-hidden rounded-xl border border-border bg-card">
        <div className="border-b border-border bg-muted/40 px-4 py-2.5 text-sm font-semibold">
          Full comparison
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[36rem] text-sm">
            <thead>
              <tr className="border-b border-border text-left text-[11px] uppercase tracking-wider text-muted-foreground">
                <th className="px-4 py-3 font-medium">Indicator</th>
                <th className="px-4 py-3 font-medium">{left.name}</th>
                <th className="px-4 py-3 font-medium">{right.name}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              <CompareRow
                label="Basin Health Score"
                a={<ScoreCell score={left.score} trend={left.trend} />}
                b={<ScoreCell score={right.score} trend={right.trend} />}
              />
              {["quantity", "quality", "habitat"].map((key) => {
                const siA = left.subIndices.find((s) => s.key === key)
                const siB = right.subIndices.find((s) => s.key === key)
                if (!siA || !siB) return null
                return (
                  <CompareRow
                    key={key}
                    label={siA.label}
                    a={<ScoreCell score={siA.score} trend={siA.trend} />}
                    b={<ScoreCell score={siB.score} trend={siB.trend} />}
                  />
                )
              })}
              <CompareRow
                label="Net BHS trend (pts)"
                a={<TrendBadge value={left.trend} />}
                b={<TrendBadge value={right.trend} />}
              />
              <CompareRow
                label="Area"
                a={
                  <span className="text-muted-foreground">
                    {left.areaKm2.toLocaleString()} km²
                  </span>
                }
                b={
                  <span className="text-muted-foreground">
                    {right.areaKm2.toLocaleString()} km²
                  </span>
                }
              />
              <CompareRow
                label="Population"
                a={<span className="text-muted-foreground">{left.populationM}M people</span>}
                b={<span className="text-muted-foreground">{right.populationM}M people</span>}
              />
              <CompareRow
                label="Asset exposure"
                a={
                  <span className="font-medium">
                    ${left.assets.reduce((s, a) => s + a.exposureUsdM, 0)}M
                  </span>
                }
                b={
                  <span className="font-medium">
                    ${right.assets.reduce((s, a) => s + a.exposureUsdM, 0)}M
                  </span>
                }
              />
              <CompareRow
                label="Primary sourcing exposure"
                a={
                  <span className="text-muted-foreground">{primaryExposureSummary(left)}</span>
                }
                b={
                  <span className="text-muted-foreground">{primaryExposureSummary(right)}</span>
                }
              />
            </tbody>
          </table>
        </div>
        <div className="border-t border-border bg-muted/20 px-4 py-2.5 text-[11px] text-muted-foreground">
          Scores derived from{" "}
          <span className="font-medium text-foreground">Copernicus Sentinel-2 L2A</span> (CDSE Statistical API) ·{" "}
          <span className="font-medium text-foreground">ERA5</span> precipitation via Open-Meteo ·{" "}
          <span className="font-medium text-foreground">WRI Aqueduct 4.0</span> withdrawal stress.
          BHS = 45% Quantity + 35% Habitat + 20% Quality.
        </div>
      </div>
    </div>
  )
}

function CompareRow({
  label,
  a,
  b,
}: {
  label: string
  a: React.ReactNode
  b: React.ReactNode
}) {
  return (
    <tr className="hover:bg-muted/30">
      <td className="px-4 py-3 text-xs font-medium text-muted-foreground">{label}</td>
      <td className="px-4 py-3">{a}</td>
      <td className="px-4 py-3">{b}</td>
    </tr>
  )
}

function ScoreCell({ score, trend }: { score: number; trend: number }) {
  const color =
    score >= 70
      ? "text-[var(--rag-green)]"
      : score >= 45
        ? "text-[var(--rag-amber)]"
        : "text-[var(--rag-red)]"
  return (
    <span className="inline-flex items-baseline gap-2">
      <span className={`text-lg font-semibold tabular-nums ${color}`}>{score}</span>
      <TrendBadge value={trend} tiny />
    </span>
  )
}

function TrendBadge({ value, tiny }: { value: number; tiny?: boolean }) {
  const size = tiny ? "text-[10px]" : "text-xs"
  if (value === 0)
    return (
      <span className={`${size} text-muted-foreground inline-flex items-center`}>
        <Minus className="h-3 w-3" />
      </span>
    )
  const positive = value > 0
  const Icon = positive ? ArrowUp : ArrowDown
  return (
    <span
      className={`${size} font-medium inline-flex items-center gap-0.5 ${positive ? "text-[var(--rag-green)]" : "text-[var(--rag-red)]"}`}
    >
      <Icon className="h-3 w-3" />
      {positive ? "+" : ""}
      {value}
    </span>
  )
}
