"use client"

import React, { useState } from "react"
import Link from "next/link"
import type { Basin } from "@/lib/basins"
import { getProjectsForBasin } from "@/lib/basins"
import { SatelliteImage } from "@/components/satellite-image"
import { useLiveScoreAutoRefresh } from "@/components/live-score-auto-refresh"
import { getDemoInputs, type SatelliteInputs } from "@/lib/score"
import { formatLiveScoreSourceLabel, type LiveScoreResponse, type HistoricalSubScore } from "@/lib/live-score"
import { DataStateBadge } from "@/components/data-state-badge"

// ── types ──────────────────────────────────────────────────────────────────
type Tab = "health" | "compliance" | "trends" | "alerts" | "sites" | "steward"
type Layer = "ndwi" | "ndvi" | "mndwi" | "true"
type Persona = "sustain" | "procure"

// ── constants ──────────────────────────────────────────────────────────────
const TABS: { id: Tab; name: string; badge?: number }[] = [
  { id: "health",     name: "Health" },
  { id: "compliance", name: "Compliance" },
  { id: "trends",     name: "Trends" },
  { id: "alerts",     name: "Alerts" },
  { id: "sites",      name: "Sites" },
  { id: "steward",    name: "Stewardship" },
]

const LAYERS: { id: Layer; name: string; full: string }[] = [
  { id: "ndwi",  name: "NDWI",  full: "Surface water (Sentinel-2)" },
  { id: "ndvi",  name: "NDVI",  full: "Vegetation (Sentinel-2)" },
  { id: "mndwi", name: "MNDWI", full: "Water emphasis (Sentinel-2)" },
  { id: "true",  name: "True",  full: "True colour (Sentinel-2)" },
]

const TIMELINE = [
  "2022-01","2022-04","2022-07","2022-10",
  "2023-01","2023-04","2023-07","2023-10",
  "2024-01","2024-04","2024-07","2024-10",
  "2025-01","2025-04","2025-07","2025-10",
  "2026-01","2026-04",
]

const LAYER_LEGEND: Record<Layer, { from: string; to: string; lo: string; hi: string }> = {
  ndwi:  { from: "#b08e4a", to: "#1f6f9c", lo: "−0.4", hi: "+0.6" },
  ndvi:  { from: "#9b6e34", to: "#3a7d3a", lo: "−0.1", hi: "+0.9" },
  mndwi: { from: "#b08e4a", to: "#2a5f8f", lo: "−0.4", hi: "+0.8" },
  true:  { from: "#c8b89a", to: "#4a7a5a", lo: "land",  hi: "water" },
}



// ── colour helpers ─────────────────────────────────────────────────────────
const RAG_COLOR: Record<string, string> = { green: "#10b981", amber: "#f59e0b", red: "#ef4444" }
const RAG_LABEL: Record<string, string> = { green: "GREEN", amber: "AMBER", red: "RED" }
const INK = { 1: "#0d1b2a", 2: "#2a3d52", 3: "#5a7080", 4: "#8a9aaa" }

// ── SVG sparkline ──────────────────────────────────────────────────────────
function Sparkline({ values, color = INK[3], fill, height = 36 }: { values: number[]; color?: string; fill?: string; height?: number }) {
  if (values.length < 2) return null
  const w = 200, h = height, pad = 2
  const mn = Math.min(...values), mx = Math.max(...values)
  const rng = mx - mn || 1
  const pts = values.map((v, i) => [
    pad + (i / (values.length - 1)) * (w - pad * 2),
    pad + (1 - (v - mn) / rng) * (h - pad * 2),
  ])
  const d = pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p[0]} ${p[1]}`).join(" ")
  const fillD = `${d} L ${pts.at(-1)![0]} ${h} L ${pts[0][0]} ${h} Z`
  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" style={{ width: "100%", height }}>
      {fill && <path d={fillD} fill={fill} />}
      <path d={d} fill="none" stroke={color} strokeWidth="1.5" />
    </svg>
  )
}

// ── indicator helpers ──────────────────────────────────────────────────────
function buildIndicators(basinId: string, inputs?: SatelliteInputs) {
  const inp = inputs ?? getDemoInputs(basinId)
  if (!inp) return []
  return [
    { name: "NDWI Δ",       val: (inp.ndwiMean - inp.ndwiBaseline).toFixed(3), sub: "vs 5yr mean",                source: "S2" },
    { name: "Soil moisture", val: `${Math.round(inp.ndmiMean * 50 + 25)}%`,    sub: inp.ndmiMean < 0.05 ? "↓ deficit" : "normal", source: "S1" },
    { name: "NDVI riparian", val: inp.ndviRiparianMean.toFixed(2),              sub: `${inp.ndviDelta3yr >= 0 ? "+" : ""}${inp.ndviDelta3yr.toFixed(3)} seasonal`, source: "S2" },
    { name: "Chl-a proxy",   val: `${(inp.b05b04Ratio * 6).toFixed(1)} µg/L`,  sub: inp.b05b04Ratio > 1.5 ? "elevated" : "within band", source: "S2" },
    { name: "Precip 90d",    val: `${Math.round(inp.precipPercentile * 2.4)} mm`, sub: `P${Math.round(inp.precipPercentile)} percentile`, source: "ERA5" },
    { name: "Bare fraction", val: `${(inp.barePixelFraction * 100).toFixed(0)}%`, sub: "NDVI < 0.2 pixels",     source: "S2" },
  ]
}

function buildTrends(basinId: string, inputs?: SatelliteInputs, hist?: HistoricalSubScore[]) {
  if (hist && hist.length >= 3) {
    return [
      { name: "Quantity score", vals: hist.map(h => h.quantity), unit: "score", color: "oklch(0.55 0.10 220)", src: "Sentinel-2 · 30d intervals" },
      { name: "Habitat score",  vals: hist.map(h => h.habitat),  unit: "score", color: "oklch(0.42 0.10 145)", src: "Sentinel-2 · 30d intervals" },
      { name: "Quality score",  vals: hist.map(h => h.quality),  unit: "score", color: "oklch(0.45 0.13 75)",  src: "Sentinel-2 · 30d intervals" },
    ]
  }
  const inp = inputs ?? getDemoInputs(basinId)
  if (!inp) return []
  const ramp = (a: number, b: number, n = 15) => Array.from({ length: n }, (_, i) => a + (b - a) * (i / (n - 1)))
  return [
    { name: "NDWI · surface water", vals: ramp(inp.ndwiBaseline + 0.06, inp.ndwiMean), unit: "idx", color: "oklch(0.55 0.10 220)", src: "Sentinel-2" },
    { name: "NDVI · riparian",      vals: ramp(inp.ndviRiparianMean - inp.ndviDelta3yr, inp.ndviRiparianMean), unit: "idx", color: "oklch(0.42 0.10 145)", src: "Sentinel-2" },
    { name: "Soil moisture",        vals: ramp(inp.ndmiMean * 50 + 32, inp.ndmiMean * 50 + 25), unit: "%",   color: "oklch(0.45 0.13 75)",  src: "Sentinel-1" },
    { name: "Precipitation 90d",    vals: ramp(inp.precipPercentile * 2.9, inp.precipPercentile * 2.4), unit: "mm", color: "oklch(0.55 0.10 220)", src: "ERA5" },
  ]
}

// ── shared styles ──────────────────────────────────────────────────────────
const S = {
  railH: { fontSize: 10, fontWeight: 600, textTransform: "uppercase" as const, letterSpacing: "0.12em", color: INK[4], marginBottom: 8, display: "flex", justifyContent: "space-between", alignItems: "center" },
  section: { padding: "14px 16px", borderBottom: "1px solid rgba(0,0,0,0.07)" },
  kpiGrid: { display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginTop: 4 },
  kpi: { background: "#fff", border: "1px solid rgba(0,0,0,0.08)", borderRadius: 8, padding: "8px 10px" },
}

// ══════════════════════════════════════════════════════════════════════════
// Panel: Health
// ══════════════════════════════════════════════════════════════════════════
// ── EU WFD ecological status from BHS ─────────────────────────────────────
function wfdStatus(score: number): { label: string; color: string; note: string } {
  if (score >= 80) return { label: "High",     color: "#0ea5e9", note: "Exceeds WFD 2027 target" }
  if (score >= 70) return { label: "Good",     color: "#10b981", note: "Meets WFD 2027 target" }
  if (score >= 55) return { label: "Moderate", color: "#f59e0b", note: "Below WFD 2027 target" }
  if (score >= 40) return { label: "Poor",     color: "#f97316", note: "Significant WFD gap — action required" }
  return              { label: "Bad",      color: "#ef4444", note: "EU infringement risk — urgent remediation" }
}

// ══════════════════════════════════════════════════════════════════════════
// EU Policy Alignment panel
// ══════════════════════════════════════════════════════════════════════════
function EUPolicyPanel({ basin }: { basin: Basin }) {
  const qty = basin.subIndices.find(s => s.key === "quantity")?.score ?? 50
  const hab = basin.subIndices.find(s => s.key === "habitat")?.score  ?? 50
  const wfd = wfdStatus(basin.score)
  const isRed   = basin.status === "red"
  const isAmber = basin.status === "amber"

  type Align = "met" | "risk" | "breach"
  const ALIGN_COLOR: Record<Align, string>  = { met: "#10b981", risk: "#f59e0b", breach: "#ef4444" }
  const ALIGN_MARK:  Record<Align, string>  = { met: "✓", risk: "◐", breach: "✗" }

  const goals: { label: string; ref: string; align: Align; note: string }[] = [
    {
      label: "Biodiversity Strategy 2030",
      ref:   "EU Bio Strategy · 30×30 target",
      align: hab >= 70 ? "met" : hab >= 45 ? "risk" : "breach",
      note:  hab < 45
        ? `Riparian habitat ${hab}/100 — active degradation works against the 30% restoration target`
        : hab < 70
          ? `Riparian habitat ${hab}/100 — monitoring required to stay on track for 2030`
          : `Riparian habitat ${hab}/100 — basin contributing to the 30×30 restoration goal`,
    },
    {
      label: "Nature Restoration Law",
      ref:   "EU NRL 2024 · rivers & wetlands",
      align: basin.score >= 55 && hab >= 55 ? "met" : basin.score >= 40 ? "risk" : "breach",
      note:  (basin.score < 55 || hab < 55)
        ? "River ecosystem below NRL threshold — legally binding restoration obligation applies to your operations here"
        : "Within NRL bounds — no immediate restoration obligation triggered for this basin",
    },
    {
      label: "Farm to Fork / Green Deal",
      ref:   "Sustainable food supply chains",
      align: qty >= 55 ? "met" : qty >= 40 ? "risk" : "breach",
      note:  qty < 45
        ? `Water availability ${qty}/100 — sourcing from this basin is material under Green Deal supply chain expectations`
        : `Water availability ${qty}/100 — within sustainable sourcing threshold`,
    },
  ]

  return (
    <div style={{ ...S.section, background: "rgba(13,27,42,0.03)", borderLeft: "3px solid rgba(13,27,42,0.12)" }}>
      {/* Header */}
      <div style={{ marginBottom: 10 }}>
        <div style={S.railH as React.CSSProperties}><span>EU Regulatory Context</span></div>
        <div style={{ fontSize: 10, color: INK[3] }}>What this basin's score means for your EU obligations</div>
      </div>

      {/* WFD status bar — most prominent */}
      <div style={{ background: wfd.color + "12", border: `1px solid ${wfd.color}30`, borderRadius: 8, padding: "8px 10px", marginBottom: 10 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: INK[1] }}>Water Framework Directive 2027</span>
          <span style={{ fontSize: 11, fontWeight: 800, color: wfd.color, fontVariantNumeric: "tabular-nums" }}>{wfd.label} status</span>
        </div>
        <div style={{ marginTop: 6, height: 6, borderRadius: 999, background: "rgba(0,0,0,0.08)", overflow: "hidden", position: "relative" }}>
          {/* WFD status zones */}
          {[
            { pct: 20, color: "#ef4444" },
            { pct: 15, color: "#f97316" },
            { pct: 15, color: "#f59e0b" },
            { pct: 10, color: "#10b981" },
            { pct: 40, color: "#0ea5e9" },
          ].reduce<{ els: React.ReactNode[]; left: number }>((acc, z) => {
            acc.els.push(
              <div key={acc.left} style={{ position: "absolute", left: `${acc.left}%`, width: `${z.pct}%`, height: "100%", background: z.color, opacity: 0.25 }} />
            )
            acc.left += z.pct
            return acc
          }, { els: [], left: 0 }).els}
          {/* Score marker */}
          <div style={{ position: "absolute", left: `${Math.max(1, Math.min(97, basin.score))}%`, top: -2, width: 3, height: 10, background: wfd.color, borderRadius: 999, transform: "translateX(-50%)" }} />
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 9, color: INK[4], marginTop: 3, fontVariantNumeric: "tabular-nums" }}>
          <span>0 · Bad</span><span>40 · Poor</span><span>55 · Moderate</span><span>70 · Good ✓</span><span>80 · High</span>
        </div>
        <div style={{ fontSize: 10, color: INK[3], marginTop: 6 }}>{wfd.note} · BHS marker at {basin.score}/100</div>
      </div>

      {/* Remaining goals */}
      {goals.slice(1).map((g, i) => {
        const c = ALIGN_COLOR[g.align]
        return (
          <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 8, padding: "6px 0", borderBottom: i < goals.length - 2 ? "1px solid rgba(0,0,0,0.05)" : "none" }}>
            <span style={{ fontSize: 13, color: c, flexShrink: 0, fontWeight: 700, width: 14, textAlign: "center" }}>{ALIGN_MARK[g.align]}</span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
                <span style={{ fontSize: 11, fontWeight: 600, color: INK[1] }}>{g.label}</span>
                <span style={{ fontSize: 9, color: INK[4], fontStyle: "italic" }}>{g.ref}</span>
              </div>
              <div style={{ fontSize: 10, color: INK[3], marginTop: 1, lineHeight: 1.4 }}>{g.note}</div>
            </div>
          </div>
        )
      })}
    </div>
  )
}

function HealthPanel({ basin, liveScore }: { basin: Basin; liveScore?: LiveScoreResponse }) {
  const activeSubIndices = liveScore?.subIndices ?? basin.subIndices
  const sub3 = activeSubIndices.filter(s => ["quantity","quality","habitat"].includes(s.key))
  const hist = liveScore?.historicalSubScores ?? []
  const sparkData: Record<string, number[]> = hist.length >= 3
    ? {
        quantity: hist.map(h => h.quantity),
        quality:  hist.map(h => h.quality),
        habitat:  hist.map(h => h.habitat),
      }
    : {
        quantity: [78,76,72,70,68,65,62,60,62,60,58,56,58,sub3.find(s=>s.key==="quantity")?.score??58],
        quality:  [62,64,66,68,70,68,70,72,71,73,71,72,71,72,sub3.find(s=>s.key==="quality")?.score??71],
        habitat:  [70,69,68,67,66,65,65,64,64,63,63,62,62,63,sub3.find(s=>s.key==="habitat")?.score??63],
      }
  const sparkLabel = hist.length >= 3 ? `${hist.length} intervals · 30d` : "15 months"
  const displayScore  = liveScore?.headline.score  ?? basin.score
  const displayStatus = liveScore?.headline.status ?? basin.status
  const displayTrend  = liveScore?.headline.trend  ?? basin.trend
  const sc = RAG_COLOR[displayStatus]
  const indicators = buildIndicators(basin.id, liveScore?.inputs)

  return (
    <>
      {/* BHS score */}
      <div style={S.section}>
        <div style={S.railH}>
          <span>Basin Health Score</span>
          <span style={{ textTransform: "none", letterSpacing: 0, fontWeight: 400 }}>
            {liveScore && "snapshot" in liveScore ? "Build snapshot" : liveScore ? formatLiveScoreSourceLabel(liveScore.sourceMode) : "Baseline"}
          </span>
        </div>
        {liveScore && (
          <div style={{ marginBottom: 8, display: "flex", gap: 6, flexWrap: "wrap" }}>
            <DataStateBadge state={liveScore.sourceStates.sentinel2} label={"snapshot" in liveScore ? "Build snapshot" : formatLiveScoreSourceLabel(liveScore.sourceMode)} />
            <DataStateBadge state={liveScore.sourceStates.era5} />
          </div>
        )}
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <span style={{ fontSize: 52, fontWeight: 700, lineHeight: 1, color: INK[1], fontVariantNumeric: "tabular-nums" }}>{displayScore}</span>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 5, background: sc + "18", border: `1px solid ${sc}44`, borderRadius: 999, padding: "2px 10px", fontSize: 10, fontWeight: 700, color: sc, letterSpacing: "0.06em" }}>
              <span style={{ width: 6, height: 6, borderRadius: "50%", background: sc, flexShrink: 0 }} />
              {RAG_LABEL[displayStatus]}
            </span>
            <span style={{ fontSize: 11, color: displayTrend < 0 ? "#ef4444" : "#10b981" }}>
              {displayTrend > 0 ? "▲" : displayTrend < 0 ? "▼" : "→"} {displayTrend > 0 ? "+" : ""}{displayTrend} pts vs 12mo
            </span>
          </div>
        </div>
        <div style={{ fontSize: 11, color: INK[3], marginTop: 8 }}>Composite of Quantity · Quality · Habitat — weighted, normalised 0–100</div>

        {/* Sub-score bars */}
        <div style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 10 }}>
          {sub3.map(s => {
            const c = RAG_COLOR[s.score >= 70 ? "green" : s.score >= 45 ? "amber" : "red"]
            return (
              <div key={s.key}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 4 }}>
                  <span style={{ fontSize: 11, fontWeight: 600, color: INK[2] }}>{s.label}</span>
                  <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
                    <span style={{ fontSize: 18, fontWeight: 700, color: c, fontVariantNumeric: "tabular-nums" }}>{s.score}</span>
                    <span style={{ fontSize: 10, color: s.trend < 0 ? "#ef4444" : "#10b981" }}>{s.trend > 0 ? "+" : ""}{s.trend}</span>
                  </div>
                </div>
                <div style={{ height: 6, borderRadius: 999, background: "rgba(0,0,0,0.08)", overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${s.score}%`, background: c, borderRadius: 999, transition: "width 0.6s ease" }} />
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* EU Policy Alignment */}
      <EUPolicyPanel basin={basin} />

      {/* Indicators KPI grid */}
      <div style={S.section}>
        <div style={S.railH}><span>Indicators · last 90 days</span><span style={{ textTransform: "none", letterSpacing: 0, fontWeight: 400 }}>Sentinel-1/2 · ERA5</span></div>
        <div style={S.kpiGrid}>
          {indicators.map(ind => (
            <div key={ind.name} style={S.kpi}>
              <div style={{ fontSize: 10, color: INK[4], marginBottom: 2 }}>{ind.name}</div>
              <div style={{ fontSize: 14, fontWeight: 700, color: INK[1], fontVariantNumeric: "tabular-nums" }}>{ind.val}</div>
              <div style={{ fontSize: 10, color: INK[3], marginTop: 1 }}>{ind.sub} · <span style={{ color: INK[4] }}>{ind.source}</span></div>
            </div>
          ))}
        </div>
      </div>

      {/* Sparklines */}
      <div style={S.section}>
        <div style={S.railH}><span>Sub-score trajectories</span><span style={{ textTransform: "none", letterSpacing: 0, fontWeight: 400 }}>{sparkLabel}</span></div>
        {[
          { key: "quantity", label: "Quantity", color: "oklch(0.55 0.10 220)", fill: "oklch(0.55 0.10 220 / 0.10)" },
          { key: "quality",  label: "Quality",  color: "oklch(0.42 0.10 145)", fill: "oklch(0.42 0.10 145 / 0.10)" },
          { key: "habitat",  label: "Habitat",  color: "oklch(0.55 0.13 75)",  fill: "oklch(0.55 0.13 75 / 0.10)" },
        ].map(t => (
          <div key={t.key} style={{ background: "#fff", border: "1px solid rgba(0,0,0,0.08)", borderRadius: 8, padding: "8px 10px", marginBottom: 8 }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, marginBottom: 4 }}>
              <span style={{ fontWeight: 600, color: INK[2] }}>{t.label}</span>
              <span style={{ color: INK[4], fontVariantNumeric: "tabular-nums" }}>{sparkData[t.key]?.at(-1)} / 100</span>
            </div>
            <Sparkline values={sparkData[t.key] ?? []} color={t.color} fill={t.fill} height={36} />
          </div>
        ))}
      </div>
    </>
  )
}

// ══════════════════════════════════════════════════════════════════════════
// Panel: Compliance
// ══════════════════════════════════════════════════════════════════════════
// Compute framework coverage from real basin sub-index scores
function buildFrameworks(basin: Basin) {
  const qty  = basin.subIndices.find(s => s.key === "quantity")?.score ?? 50
  const qual = basin.subIndices.find(s => s.key === "quality")?.score  ?? 50
  const hab  = basin.subIndices.find(s => s.key === "habitat")?.score  ?? 50
  const wdl  = basin.subIndices.find(s => s.key === "withdrawal")?.score ?? 50
  const isRed     = basin.status === "red"
  const isAmber   = basin.status === "amber"
  const declining = basin.trend <= -5
  const egnosCount = basin.assets.filter(a => a.galileo?.enhanced).length

  type Ok = true | "warn" | false
  type Item = { ok: Ok; t: string; source: string }

  return [
    {
      id: "csrd", name: "CSRD · ESRS E3", desc: "Water & marine resources disclosure",
      status: (isRed ? "warn" : "ok") as "ok" | "warn" | "bad",
      coveragePct: isRed ? 55 : isAmber ? 72 : 89,
      detail: `${isRed || isAmber ? "Mandatory" : "Standard"} E3-4 disclosure triggered`,
      items: [
        { ok: true        as Ok, t: `E3-4a Water stress flag — BHS ${basin.score}/100 (${basin.status}); ${isRed || isAmber ? "water-stressed area confirmed" : "below stress threshold"}`,   source: "NDWI · Sentinel-2" },
        { ok: true        as Ok, t: `E3-4b BHS net trend — ${basin.trend > 0 ? "+" : ""}${basin.trend} pts (weighted sub-indices); ERA5 precip in quantity where configured`, source: "NDWI, NDMI · S2 + ERA5" },
        { ok: (qual >= 45) as Ok, t: qual < 45 ? `⚠ E3-4c Quality — turbidity / Chl-a breach (${qual}/100); elevated in monitoring window`     : `E3-4c Quality — within range (${qual}/100)`,                source: "B04/B05 ratio · Sentinel-2" },
        { ok: (!declining) as Ok, t: declining ? "⚠ E3-2 Action plan required — BHS declining > 5 pts/yr; escalation recommended"               : "E3-2 Trend stable — action plan not escalated",              source: "BHS composite · all sources" },
        { ok: false       as Ok, t: "E3-5 Water discharge quality — in-situ lab data not yet linked; client upload required",                                                                  source: "Required: client upload" },
      ] as Item[],
    },
    {
      id: "csddd", name: "CSDDD", desc: "Supply chain water adverse-impact due diligence",
      status: (isRed ? "bad" : isAmber ? "warn" : "ok") as "ok" | "warn" | "bad",
      coveragePct: isRed ? 42 : isAmber ? 60 : 83,
      detail: isRed ? "⚠ Adverse impact confirmed — response required" : "Risk within threshold",
      items: [
        { ok: true        as Ok, t: `Art. 8 Adverse impact identified — ${basin.name} BHS ${basin.score}/100; basin flagged`,                                                                  source: "BHS composite score" },
        { ok: true        as Ok, t: `Art. 8 Assets geolocated — ${basin.assetCount} site(s); ${egnosCount} EGNOS-certified (sub-metre precision)`,                                            source: "Galileo / EGNOS" },
        { ok: (!isRed)    as Ok, t: isRed ? "⚠ Art. 9 Mitigation plan required — risk above CSDDD threshold; 90-day response window"                                                          : "Art. 9 Risk within threshold — monitoring mode",  source: "BHS · composite score" },
        { ok: (qty >= 45) as Ok, t: qty < 45 ? `⚠ Art. 8 Water quantity adverse impact confirmed (qty ${qty}/100) — supplier engagement required`                                             : `Art. 8 Quantity impact within bounds (${qty}/100)`, source: "NDWI, NDMI · Sentinel-2" },
        { ok: false       as Ok, t: "Art. 11 Stakeholder consultation record — not yet uploaded",                                                                                              source: "Required: client upload" },
      ] as Item[],
    },
    {
      id: "sbtn", name: "SBTN Freshwater", desc: "Science-based water quantity & quality targets",
      status: (qty >= 55 && hab >= 55 ? "ok" : "warn") as "ok" | "warn" | "bad",
      coveragePct: Math.round((qty * 0.6 + hab * 0.4)),
      detail: `Quantity target: ${qty >= 70 ? "met" : qty >= 45 ? "at risk" : "⚠ breached"}`,
      items: [
        { ok: true        as Ok, t: `Step 1 Assess — ${basin.name} scoped as priority freshwater location`,                                                                                    source: "HydroBASINS + BHS" },
        { ok: true        as Ok, t: `Step 2 Interpret — Quantity ${qty} · Quality ${qual} · Habitat ${hab} (all 0–100)`,                                                                      source: "Sentinel-2 + ERA5" },
        { ok: (qty >= 45) as Ok, t: qty < 45 ? `⚠ Step 3 Target — quantity reduction target breached; intervention required`                                                                  : `Step 3 Target — quantity maintained (${qty}/100)`,  source: "NDWI trend · Sentinel-2" },
        { ok: (hab >= 55) as Ok, t: hab < 55 ? `⚠ Step 4 Act — riparian habitat below target; restoration action required (${hab}/100)`                                                       : `Step 4 Act — habitat within target (${hab}/100)`,   source: "NDVI · Sentinel-2" },
      ] as Item[],
    },
    {
      id: "tnfd", name: "TNFD LEAP", desc: "Nature-related risk identification & disclosure",
      status: (isRed ? "warn" : "ok") as "ok" | "warn" | "bad",
      coveragePct: isRed ? 62 : isAmber ? 75 : 88,
      detail: "Locate & Evaluate complete",
      items: [
        { ok: true        as Ok, t: `Locate — ${basin.assetCount} asset(s) within ${basin.name} boundary; ${egnosCount > 0 ? egnosCount + " EGNOS-certified" : "standard GPS"}`,              source: "Galileo / EGNOS" },
        { ok: true        as Ok, t: `Evaluate — Freshwater dependency confirmed; withdrawal pressure ${wdl}/100`,                                                                               source: "BHS sub-indices" },
        { ok: (!isRed)    as Ok, t: isRed ? "⚠ Assess — Material nature-related risk; annual report disclosure required"                                                                       : "Assess — Risk below materiality threshold",         source: "BHS composite score" },
        { ok: false       as Ok, t: "Prepare — Board-level risk disclosure draft not yet generated",                                                                                            source: "Required: client action" },
      ] as Item[],
    },
  ]
}

function CompliancePanel({ basin }: { basin: Basin }) {
  const STATUS_COLOR = { ok: "#10b981", warn: "#f59e0b", bad: "#ef4444" }
  const STATUS_LABEL = { ok: "On track", warn: "Attention", bad: "At risk" }
  const frameworks = buildFrameworks(basin)
  const avgCoverage = Math.round(frameworks.reduce((s, f) => s + f.coveragePct, 0) / frameworks.length)
  const auditReady  = frameworks.filter(f => f.status === "ok").length

  function downloadDisclosure() {
    const payload = {
      reportType: "BasinPulse Compliance Evidence Pack",
      methodology: "bhs-v0.4.2",
      generatedAt: new Date().toISOString(),
      basin: { id: basin.id, name: basin.name, score: basin.score, status: basin.status, trend: basin.trend },
      frameworks: frameworks.map(f => ({
        framework: f.id.toUpperCase(),
        name: f.name,
        status: f.status,
        coveragePct: f.coveragePct,
        detail: f.detail,
        requirements: f.items.map(it => ({ status: it.ok === true ? "covered" : it.ok === "warn" ? "partial" : "missing", requirement: it.t, evidenceSource: it.source })),
      })),
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" })
    const url  = URL.createObjectURL(blob)
    const a    = document.createElement("a")
    a.href = url
    a.download = `basinpulse-${basin.id}-compliance-evidence.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <>
      {/* Summary strip */}
      <div style={S.section}>
        <div style={S.railH}><span>Regulatory evidence coverage</span><span style={{ textTransform: "none", letterSpacing: 0, fontWeight: 400 }}>FY 2026 · {basin.name}</span></div>
        <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
          {[
            { label: "Avg coverage",  val: `${avgCoverage}%`,       sub: "satellite-evidenced" },
            { label: "On track",      val: auditReady,               sub: `${frameworks.length - auditReady} need attention` },
            { label: "Missing items", val: frameworks.reduce((n, f) => n + f.items.filter(i => i.ok === false).length, 0), sub: "require client upload" },
          ].map(k => (
            <div key={k.label} style={{ flex: 1, ...S.kpi }}>
              <div style={{ fontSize: 10, color: INK[4] }}>{k.label}</div>
              <div style={{ fontSize: 20, fontWeight: 700, color: INK[1] }}>{k.val}</div>
              <div style={{ fontSize: 10, color: INK[3] }}>{k.sub}</div>
            </div>
          ))}
        </div>

        {/* Framework status list */}
        {frameworks.map(f => {
          const c = STATUS_COLOR[f.status]
          return (
            <div key={f.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 0", borderBottom: "1px solid rgba(0,0,0,0.06)" }}>
              {/* Coverage bar */}
              <div style={{ width: 36, flexShrink: 0 }}>
                <div style={{ height: 4, borderRadius: 999, background: "rgba(0,0,0,0.08)", overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${f.coveragePct}%`, background: c, borderRadius: 999 }} />
                </div>
                <div style={{ fontSize: 9, color: INK[4], textAlign: "center", marginTop: 2, fontVariantNumeric: "tabular-nums" }}>{f.coveragePct}%</div>
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: INK[1] }}>{f.name}</div>
                <div style={{ fontSize: 10, color: INK[3], overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{f.detail}</div>
              </div>
              <span style={{ fontSize: 9, fontWeight: 700, padding: "2px 7px", borderRadius: 999, background: c + "18", color: c, border: `1px solid ${c}44`, flexShrink: 0 }}>
                {STATUS_LABEL[f.status]}
              </span>
            </div>
          )
        })}
      </div>

      {/* Per-framework requirement detail */}
      {frameworks.map(f => (
        <div key={f.id} style={S.section}>
          <div style={S.railH}>
            <span>{f.name}</span>
            <span style={{ textTransform: "none", letterSpacing: 0, fontWeight: 400, color: INK[4] }}>{f.desc}</span>
          </div>
          {f.items.map((it, i) => (
            <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 8, padding: "6px 0", borderBottom: i < f.items.length - 1 ? "1px solid rgba(0,0,0,0.05)" : "none" }}>
              <span style={{ fontSize: 13, color: it.ok === true ? "#10b981" : it.ok === "warn" ? "#f59e0b" : "#d1d5db", flexShrink: 0, marginTop: 0 }}>
                {it.ok === true ? "✓" : it.ok === "warn" ? "◐" : "○"}
              </span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 11, color: it.ok === false ? INK[4] : INK[2], lineHeight: 1.4 }}>{it.t}</div>
                <div style={{ fontSize: 9, color: INK[4], marginTop: 2, fontStyle: "italic" }}>Evidence: {it.source}</div>
              </div>
            </div>
          ))}
        </div>
      ))}

      {/* Export */}
      <div style={{ ...S.section, borderBottom: "none" }}>
        <button
          onClick={downloadDisclosure}
          style={{ fontSize: 12, color: "oklch(0.55 0.10 220)", fontWeight: 600, cursor: "pointer", background: "none", border: "none", padding: 0 }}
        >
          ↓ Export compliance evidence pack (.json)
        </button>
      </div>
    </>
  )
}

// ══════════════════════════════════════════════════════════════════════════
// Panel: Trends
// ══════════════════════════════════════════════════════════════════════════
function TrendsPanel({ basin, liveScore }: { basin: Basin; liveScore?: LiveScoreResponse }) {
  const hist = liveScore?.historicalSubScores
  const series = buildTrends(basin.id, liveScore?.inputs, hist)
  const isLive = (hist?.length ?? 0) >= 3
  const dateLabel = isLive
    ? `${hist![0].date} — ${hist![hist!.length - 1].date}`
    : "Jan 2022 — Apr 2026"
  const sourceNote = isLive
    ? "Sentinel-2 · 30-day interval BHS sub-scores from Copernicus archive."
    : "Synthesised from Copernicus archive — Sentinel-1/2 scenes + ERA5 monthly aggregates."
  return (
    <>
      <div style={S.section}>
        <div style={S.railH}><span>Multi-year trajectories</span><span style={{ textTransform: "none", letterSpacing: 0, fontWeight: 400 }}>{dateLabel}</span></div>
        <div style={{ fontSize: 11, color: INK[3] }}>{sourceNote}</div>
      </div>
      {series.map(s => {
        const first = s.vals[0], last = s.vals.at(-1)!
        const delta = ((last - first) / Math.abs(first || 1)) * 100
        return (
          <div key={s.name} style={S.section}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 2 }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: INK[1] }}>{s.name}</span>
              <span style={{ fontSize: 11, color: INK[3], fontVariantNumeric: "tabular-nums" }}>{last.toFixed(s.unit === "%" || s.unit === "mm" || s.unit === "score" ? 0 : 2)}{s.unit !== "idx" && s.unit !== "score" ? " " + s.unit : ""}</span>
            </div>
            <div style={{ fontSize: 10, color: INK[4], marginBottom: 6 }}>
              {s.src} · Δ vs first interval{" "}
              <span style={{ color: delta < 0 ? "#ef4444" : "#10b981", fontVariantNumeric: "tabular-nums" }}>
                {delta > 0 ? "+" : ""}{delta.toFixed(1)}%
              </span>
            </div>
            <Sparkline values={s.vals} color={s.color} fill={`${s.color.slice(0, -1)} / 0.10)`} height={42} />
          </div>
        )
      })}
    </>
  )
}

// ══════════════════════════════════════════════════════════════════════════
// Panel: Alerts
// ══════════════════════════════════════════════════════════════════════════
function AlertsPanel({ basin, liveScore }: { basin: Basin; liveScore?: LiveScoreResponse }) {
  const SEV_COLOR: Record<string, string> = { drought: "#ef4444", flood: "#3b82f6", pollution: "#f59e0b", habitat: "#10b981", regulatory: "#6366f1" }
  const SEV_LABEL: Record<string, string> = { drought: "HIGH", flood: "MED", pollution: "MED", habitat: "MED", regulatory: "LOW" }
  const alerts = [
    ...(liveScore?.alerts.map((alert) => ({
      kind: alert.kind,
      summary: `${alert.title}: ${alert.summary}`,
      date: alert.date,
    })) ?? []),
    ...basin.signals,
  ]
  return (
    <>
      <div style={S.section}>
        <div style={S.railH}><span>Active alerts</span><span style={{ textTransform: "none", letterSpacing: 0, fontWeight: 400 }}>{alerts.length} open</span></div>
        {alerts.length === 0 && <div style={{ fontSize: 12, color: INK[4] }}>No active alerts — basin conditions within normal range.</div>}
        {alerts.map((sig, i) => {
          const c = SEV_COLOR[sig.kind] ?? "#6b7280"
          return (
            <div key={i} style={{ display: "flex", gap: 10, padding: "10px 0", borderBottom: i < alerts.length - 1 ? "1px solid rgba(0,0,0,0.06)" : "none" }}>
              <div style={{ width: 3, borderRadius: 999, background: c, flexShrink: 0 }} />
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", gap: 6, alignItems: "center", marginBottom: 3 }}>
                  <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: "0.1em", color: c, background: c + "18", border: `1px solid ${c}40`, borderRadius: 999, padding: "1px 6px" }}>
                    {SEV_LABEL[sig.kind] ?? "INFO"}
                  </span>
                  <span style={{ fontSize: 10, color: INK[4] }}>{sig.date}</span>
                </div>
                <div style={{ fontSize: 12, fontWeight: 600, color: INK[1], marginBottom: 3 }}>{sig.summary}</div>
                <div style={{ fontSize: 11, color: INK[3] }}>Source: Copernicus Sentinel-2 / ERA5</div>
                <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
                  {["Investigate →", "Acknowledge", "Mute 7d"].map(a => (
                    <button key={a} style={{ fontSize: 10, padding: "3px 8px", borderRadius: 6, border: "1px solid rgba(0,0,0,0.12)", background: a.startsWith("Inv") ? INK[1] : "transparent", color: a.startsWith("Inv") ? "#fff" : INK[2], cursor: "pointer" }}>{a}</button>
                  ))}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </>
  )
}

// ══════════════════════════════════════════════════════════════════════════
// Panel: Sites
// ══════════════════════════════════════════════════════════════════════════
function SitesPanel({ basin }: { basin: Basin }) {
  const totalExp = basin.assets.reduce((s, a) => s + a.exposureUsdM, 0)
  return (
    <>
      <div style={S.section}>
        <div style={S.railH}><span>Sites in basin</span><span style={{ textTransform: "none", letterSpacing: 0, fontWeight: 400 }}>{basin.assets.length} mapped</span></div>
        <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
          {[
            { label: "Assets", val: basin.assets.length },
            { label: "Red", val: basin.assets.filter(a => a.status === "red").length },
            { label: "Exposure", val: `$${totalExp}M` },
          ].map(k => (
            <div key={k.label} style={{ flex: 1, ...S.kpi }}>
              <div style={{ fontSize: 10, color: INK[4] }}>{k.label}</div>
              <div style={{ fontSize: 18, fontWeight: 700, color: INK[1] }}>{k.val}</div>
            </div>
          ))}
        </div>
      </div>
      <div style={S.section}>
        <div style={S.railH}><span>All sites</span><span style={{ textTransform: "none", letterSpacing: 0, fontWeight: 400 }}>exposure · risk</span></div>
        {basin.assets.map(a => {
          const c = RAG_COLOR[a.status]
          return (
            <div key={a.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 0", borderBottom: "1px solid rgba(0,0,0,0.06)" }}>
              <span style={{ width: 8, height: 8, borderRadius: "50%", background: c, flexShrink: 0 }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: INK[1], overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{a.name}</div>
                <div style={{ fontSize: 10, color: INK[3] }}>{a.type} · ${a.exposureUsdM}M</div>
              </div>
              <div style={{ textAlign: "right", flexShrink: 0 }}>
                <div style={{ fontSize: 16, fontWeight: 700, color: c, fontVariantNumeric: "tabular-nums" }}>{a.score}</div>
              </div>
            </div>
          )
        })}
      </div>
    </>
  )
}

// ══════════════════════════════════════════════════════════════════════════
// Panel: Stewardship
// ══════════════════════════════════════════════════════════════════════════
const STATUS_PROGRESS: Record<string, number> = { active: 50, completed: 100, planned: 5 }
const STATUS_COLOR_CLIENT: Record<string, string> = { active: "#10b981", completed: "#3b82f6", planned: "#9ca3af" }

function StewardPanel({ basin }: { basin: Basin }) {
  const projects = getProjectsForBasin(basin.id)
  const active = projects.filter(p => p.status === "active").length
  const completed = projects.filter(p => p.status === "completed").length

  if (projects.length === 0) {
    return (
      <div style={S.section}>
        <div style={S.railH}><span>Stewardship projects</span></div>
        <div style={{ fontSize: 12, color: INK[4] }}>No active stewardship projects registered for this basin.</div>
        <Link href="/projects" style={{ marginTop: 10, display: "block", fontSize: 12, color: "oklch(0.55 0.10 220)", fontWeight: 600, cursor: "pointer" }}>Browse all projects →</Link>
      </div>
    )
  }

  return (
    <>
      <div style={S.section}>
        <div style={S.railH}><span>Restoration portfolio</span><span style={{ textTransform: "none", letterSpacing: 0, fontWeight: 400 }}>HydroBASINS L8</span></div>
        <div style={{ display: "flex", gap: 8, marginBottom: 4 }}>
          {[
            { label: "Total",     val: projects.length, sub: "projects" },
            { label: "Active",    val: active,          sub: "in progress" },
            { label: "Completed", val: completed,       sub: "satellite-verified" },
          ].map(k => (
            <div key={k.label} style={{ flex: 1, ...S.kpi }}>
              <div style={{ fontSize: 10, color: INK[4] }}>{k.label}</div>
              <div style={{ fontSize: 18, fontWeight: 700, color: INK[1] }}>{k.val}</div>
              <div style={{ fontSize: 10, color: INK[3] }}>{k.sub}</div>
            </div>
          ))}
        </div>
      </div>
      <div style={S.section}>
        <div style={S.railH}><span>All projects</span><span style={{ textTransform: "none", letterSpacing: 0, fontWeight: 400 }}>{projects.length} total</span></div>
        {projects.map((p) => {
          const progress = STATUS_PROGRESS[p.status] ?? 0
          const color = STATUS_COLOR_CLIENT[p.status] ?? "#9ca3af"
          return (
            <Link key={p.id} href={`/projects/${p.id}`} style={{ textDecoration: "none" }}>
              <div style={{ background: "#fff", border: "1px solid rgba(0,0,0,0.08)", borderRadius: 10, padding: "10px 12px", marginBottom: 8, cursor: "pointer" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 4 }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 12, fontWeight: 600, color: INK[1] }}>{p.name}</div>
                    <div style={{ fontSize: 10, color: INK[3], marginTop: 2 }}>{p.subBasinName} · {p.partner.split(" / ")[0]}</div>
                  </div>
                  <span style={{ fontSize: 9, fontWeight: 700, padding: "1px 6px", borderRadius: 999, background: color + "18", color, border: `1px solid ${color}40`, flexShrink: 0, marginLeft: 8, textTransform: "capitalize" }}>
                    {p.status}
                  </span>
                </div>
                <div style={{ height: 4, borderRadius: 999, background: "rgba(0,0,0,0.07)", overflow: "hidden", marginBottom: 6 }}>
                  <div style={{ height: "100%", width: `${progress}%`, background: color, borderRadius: 999, transition: "width 0.6s ease" }} />
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, color: INK[3] }}>
                  <span>{p.areaHa.toLocaleString()} ha · {p.budget}</span>
                  {p.healthDelta.overall > 0 && (
                    <span style={{ color: "#10b981", fontWeight: 600 }}>+{p.healthDelta.overall} BHS pts</span>
                  )}
                </div>
              </div>
            </Link>
          )
        })}
        <Link href={`/projects?basin=${basin.id}`} style={{ fontSize: 12, color: "oklch(0.55 0.10 220)", fontWeight: 600, cursor: "pointer", display: "block", marginTop: 4 }}>
          View full project detail →
        </Link>
      </div>
    </>
  )
}

// ══════════════════════════════════════════════════════════════════════════
// Main component
// ══════════════════════════════════════════════════════════════════════════
export function BasinClientView({ basin, liveScore }: { basin: Basin; liveScore?: LiveScoreResponse }) {
  const { liveScore: hydratedScore } = useLiveScoreAutoRefresh({ basinId: basin.id, initialScore: liveScore })
  const [tab, setTab]         = useState<Tab>("health")
  const [persona, setPersona] = useState<Persona>("sustain")
  const [overlay, setOverlay] = useState<Layer>("true")
  const [opacity, setOpacity] = useState(0.85)
  const [timeIdx, setTimeIdx] = useState(TIMELINE.length - 1)
  const [showSites, setShowSites]       = useState(true)
  const [showProjects, setShowProjects] = useState(true)
  const [compare, setCompare]           = useState(false)

  const basinProjects = getProjectsForBasin(basin.id)

  const displayBasin = hydratedScore
    ? {
        ...basin,
        score: hydratedScore.headline.score,
        status: hydratedScore.headline.status,
        trend: hydratedScore.headline.trend,
        subIndices: hydratedScore.subIndices,
      }
    : basin
  const alertCount = basin.signals.length + (hydratedScore?.alerts.length ?? 0)
  const tabs = TABS.map((item) =>
    item.id === "alerts" && alertCount > 0 ? { ...item, badge: alertCount } : item,
  )

  const layerLeg = LAYER_LEGEND[overlay]
  const sc = RAG_COLOR[displayBasin.status]

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden" style={{ background: "#f4f3ee", fontFamily: "-apple-system, BlinkMacSystemFont, 'Inter', sans-serif" }}>

      {/* ── Top bar ── */}
      <div className="flex min-h-[52px] shrink-0 flex-wrap items-center gap-y-2 px-4 py-2 lg:flex-nowrap lg:py-0" style={{ background: "#0d1b2a", borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
        {/* Brand */}
        <div style={{ display: "flex", alignItems: "center", gap: 9, marginRight: 24 }}>
          <div style={{ width: 28, height: 28, borderRadius: 7, background: "rgba(255,255,255,0.10)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.2"><path d="M12 2 L18 11 a6 6 0 1 1 -12 0 Z"/></svg>
          </div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, color: "#fff", letterSpacing: "-0.2px" }}>BasinPulse</div>
            <div style={{ fontSize: 9, fontWeight: 600, letterSpacing: "0.14em", color: "rgba(255,255,255,0.35)", textTransform: "uppercase" }}>Satellite Water Stewardship</div>
          </div>
        </div>

        {/* Basin breadcrumb */}
        <div style={{ flex: 1, display: "flex", alignItems: "center", gap: 8 }}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth="2"><circle cx="11" cy="11" r="7"/><path d="M21 21 L 16 16"/></svg>
          <span style={{ fontSize: 12, color: "rgba(255,255,255,0.4)" }}>{displayBasin.region}</span>
          <span style={{ color: "rgba(255,255,255,0.2)" }}>›</span>
          <span style={{ fontSize: 12, fontWeight: 600, color: "#fff" }}>{displayBasin.name}</span>
          <span style={{ fontSize: 11, color: "rgba(255,255,255,0.35)", fontVariantNumeric: "tabular-nums", fontFamily: "monospace" }}>
            {displayBasin.center[1].toFixed(1)}°N, {displayBasin.center[0].toFixed(1)}°{displayBasin.center[0] >= 0 ? "E" : "W"}
          </span>
        </div>

        {/* Persona switch */}
        <div style={{ display: "flex", background: "rgba(255,255,255,0.08)", borderRadius: 8, padding: 2, gap: 2, marginRight: 16 }}>
          {([{ id: "sustain", label: "Sustainability" }, { id: "procure", label: "Procurement" }] as const).map(p => (
            <button key={p.id} onClick={() => { setPersona(p.id); setTab(p.id === "procure" ? "alerts" : "health") }}
              style={{ fontSize: 11, fontWeight: persona === p.id ? 600 : 400, padding: "4px 12px", borderRadius: 6, border: "none", cursor: "pointer", background: persona === p.id ? "#fff" : "transparent", color: persona === p.id ? "#0d1b2a" : "rgba(255,255,255,0.55)", transition: "all 0.15s" }}>
              {p.label}
            </button>
          ))}
        </div>

        {/* Live pill */}
        <div style={{ display: "flex", alignItems: "center", gap: 6, background: "rgba(16,185,129,0.15)", border: "1px solid rgba(16,185,129,0.3)", borderRadius: 999, padding: "3px 10px", marginRight: 12 }}>
          <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#10b981", boxShadow: "0 0 0 2px rgba(16,185,129,0.3)", flexShrink: 0 }} />
          <span style={{ fontSize: 10, fontWeight: 600, color: "#10b981" }}>{hydratedScore && "snapshot" in hydratedScore ? "Build snapshot" : hydratedScore ? formatLiveScoreSourceLabel(hydratedScore.sourceMode) : "Baseline inputs"}</span>
        </div>

        {/* Nav links */}
        <Link href={`/basin/${displayBasin.id}`} style={{ fontSize: 11, color: "rgba(255,255,255,0.5)", textDecoration: "none", marginRight: 12 }}>Full dashboard ↗</Link>
        <Link href="/portfolio" style={{ fontSize: 11, color: "rgba(255,255,255,0.5)", textDecoration: "none" }}>Portfolio</Link>
      </div>

      {/* ── Middle: map + right rail ── */}
      <div className="flex flex-1 flex-col overflow-hidden lg:flex-row">

        {/* Map */}
        <div className="relative min-h-[45vh] flex-1 overflow-hidden lg:min-h-0">
          <SatelliteImage
            basinId={displayBasin.id}
            layer={overlay === "mndwi" ? "mndwi" : overlay === "true" ? "true" : overlay}
            width={1400} height={900} cloudCover={25}
            alt={`Sentinel-2 ${overlay.toUpperCase()} of ${displayBasin.name}`}
            aspectClassName="h-full w-full"
            className="rounded-none border-0 object-cover"
          />

          {/* Site markers overlay */}
          {(() => {
            const [minLon, minLat, maxLon, maxLat] = displayBasin.bbox
            const pos = (center: [number, number]) => ({
              px: Math.max(4, Math.min(92, ((center[0] - minLon) / (maxLon - minLon)) * 100)),
              py: Math.max(8, Math.min(82, ((maxLat - center[1]) / (maxLat - minLat)) * 100)),
            })
            return (
              <>
                {/* Asset site markers */}
                {showSites && displayBasin.assets.map(a => {
                  const c = RAG_COLOR[a.status]
                  const { px, py } = pos(a.center)
                  return (
                    <div key={a.id} style={{ position: "absolute", left: `${px}%`, top: `${py}%`, transform: "translate(-50%,-50%)", cursor: "pointer", zIndex: 10 }}>
                      <div style={{ width: 12, height: 12, borderRadius: "50%", background: c, border: "2px solid #fff", boxShadow: "0 1px 4px rgba(0,0,0,0.4)" }} />
                      <div style={{ position: "absolute", top: 15, left: "50%", transform: "translateX(-50%)", fontSize: 9, fontWeight: 600, color: "#0d1b2a", background: "rgba(255,255,255,0.92)", borderRadius: 4, padding: "1px 4px", whiteSpace: "nowrap", boxShadow: "0 1px 3px rgba(0,0,0,0.15)" }}>
                        {a.name.split(" ").slice(0, 2).join(" ")}
                      </div>
                    </div>
                  )
                })}

                {/* Restoration project markers — green diamond */}
                {showProjects && basinProjects.map(p => {
                  const { px, py } = pos(p.center)
                  const statusC = p.status === "completed" ? "#3b82f6" : p.status === "planned" ? "#9ca3af" : "#10b981"
                  return (
                    <Link key={p.id} href={`/projects/${p.id}`} style={{ position: "absolute", left: `${px}%`, top: `${py}%`, transform: "translate(-50%,-50%)", cursor: "pointer", zIndex: 11, textDecoration: "none" }}>
                      {/* Diamond shape */}
                      <div style={{ width: 11, height: 11, background: statusC, border: "2px solid #fff", boxShadow: `0 0 0 1.5px ${statusC}, 0 2px 5px rgba(0,0,0,0.4)`, transform: "rotate(45deg)" }} />
                      <div style={{ position: "absolute", top: 15, left: "50%", transform: "translateX(-50%)", fontSize: 9, fontWeight: 600, color: "#fff", background: `${statusC}ee`, borderRadius: 4, padding: "1px 5px", whiteSpace: "nowrap", boxShadow: "0 1px 3px rgba(0,0,0,0.25)" }}>
                        {p.name.split(" ").slice(0, 3).join(" ")}
                      </div>
                    </Link>
                  )
                })}
              </>
            )
          })()}

          {/* Legend */}
          <div style={{ position: "absolute", bottom: 72, left: 16, background: "rgba(13,27,42,0.88)", backdropFilter: "blur(8px)", borderRadius: 10, padding: "10px 12px", minWidth: 160, border: "1px solid rgba(255,255,255,0.08)" }}>
            <div style={{ fontSize: 9, fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: "rgba(255,255,255,0.45)", marginBottom: 6 }}>
              Layer · opacity {Math.round(opacity * 100)}%
            </div>
            <div style={{ fontSize: 11, fontWeight: 700, color: "#fff", marginBottom: 6 }}>{LAYERS.find(l => l.id === overlay)?.full}</div>
            <div style={{ height: 6, borderRadius: 999, background: `linear-gradient(90deg, ${layerLeg.from}, ${layerLeg.to})`, marginBottom: 4 }} />
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 9, color: "rgba(255,255,255,0.45)", fontVariantNumeric: "tabular-nums", marginBottom: 8 }}>
              <span>{layerLeg.lo}</span><span>{layerLeg.hi}</span>
            </div>
            <input aria-label="Layer opacity" type="range" min={0} max={100} value={Math.round(opacity * 100)}
              onChange={e => setOpacity(parseInt(e.target.value) / 100)}
              style={{ width: "100%", accentColor: "oklch(0.78 0.13 220)" }} />
            <div style={{ fontSize: 9, color: "rgba(255,255,255,0.35)", marginTop: 4 }}>{TIMELINE[timeIdx]}</div>
          </div>

          {/* Zoom controls */}
          <div style={{ position: "absolute", right: 16, top: "50%", transform: "translateY(-50%)", display: "flex", flexDirection: "column", gap: 2 }}>
            {[
              { label: "Zoom in", symbol: "+" },
              { label: "Zoom out", symbol: "−" },
              { label: "Reset map view", symbol: "⊙" },
            ].map(z => (
              <button key={z.label} aria-label={z.label} style={{ width: 32, height: 32, borderRadius: 8, background: "rgba(13,27,42,0.80)", backdropFilter: "blur(8px)", border: "1px solid rgba(255,255,255,0.08)", color: "#fff", fontSize: 16, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>{z.symbol}</button>
            ))}
          </div>
        </div>

        {/* ── Right rail ── */}
        <div className="flex min-h-0 w-full flex-1 flex-col overflow-hidden lg:w-[380px] lg:flex-none" style={{ background: "#fff", borderLeft: "1px solid rgba(0,0,0,0.08)" }}>

          {/* Tabs */}
          <div role="tablist" aria-label="Basin client sections" style={{ display: "flex", borderBottom: "1px solid rgba(0,0,0,0.08)", flexShrink: 0, overflowX: "auto" }}>
            {tabs.map(t => (
              <button key={t.id} id={`client-tab-${t.id}`} role="tab" aria-selected={tab === t.id} aria-controls={`client-panel-${t.id}`} onClick={() => setTab(t.id)}
                style={{ flex: "0 0 auto", padding: "10px 12px", fontSize: 11, fontWeight: tab === t.id ? 700 : 500, color: tab === t.id ? "#0d1b2a" : "#8a9aaa", background: "none", border: "none", borderBottom: tab === t.id ? "2px solid #0d1b2a" : "2px solid transparent", cursor: "pointer", display: "flex", alignItems: "center", gap: 5, whiteSpace: "nowrap" }}>
                {t.name}
                {t.badge != null && (
                  <span style={{ fontSize: 9, fontWeight: 700, padding: "1px 5px", borderRadius: 999, background: "#ef4444", color: "#fff" }}>{t.badge}</span>
                )}
              </button>
            ))}
          </div>

          {/* Basin header */}
          <div style={{ padding: "12px 16px", borderBottom: "1px solid rgba(0,0,0,0.08)", flexShrink: 0, background: "#f4f3ee" }}>
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
              <div>
                <div style={{ fontSize: 15, fontWeight: 700, color: INK[1] }}>{displayBasin.name}</div>
                <div style={{ fontSize: 11, color: INK[3], marginTop: 2 }}>{displayBasin.region} · {displayBasin.countries.join(", ")}</div>
                <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
                  <span style={{ fontSize: 10, color: INK[3] }}>💧 {displayBasin.areaKm2.toLocaleString()} km²</span>
                  <span style={{ fontSize: 10, color: INK[3] }}>· {displayBasin.populationM}M people</span>
                </div>
              </div>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 5, background: sc + "18", border: `1px solid ${sc}44`, borderRadius: 999, padding: "3px 10px", fontSize: 10, fontWeight: 700, color: sc, letterSpacing: "0.06em", flexShrink: 0 }}>
                <span style={{ width: 6, height: 6, borderRadius: "50%", background: sc }} />
                {RAG_LABEL[displayBasin.status]}
              </span>
            </div>
          </div>

          {/* Panel content */}
          <div id={`client-panel-${tab}`} role="tabpanel" aria-labelledby={`client-tab-${tab}`} style={{ flex: 1, overflowY: "auto" }}>
            {tab === "health"     && <HealthPanel basin={displayBasin} liveScore={hydratedScore} />}
            {tab === "compliance" && <CompliancePanel basin={displayBasin} />}
            {tab === "trends"     && <TrendsPanel basin={displayBasin} liveScore={hydratedScore} />}
            {tab === "alerts"     && <AlertsPanel basin={displayBasin} liveScore={hydratedScore} />}
            {tab === "sites"      && <SitesPanel basin={displayBasin} />}
            {tab === "steward"    && <StewardPanel basin={displayBasin} />}
          </div>
        </div>
      </div>

      {/* ── Bottom dock ── */}
      <div className="flex min-h-[48px] shrink-0 items-center gap-2 overflow-x-auto px-4 py-2" style={{ background: "#0d1b2a", borderTop: "1px solid rgba(255,255,255,0.06)" }}>
        {/* Layer buttons */}
        <div style={{ display: "flex", gap: 4, background: "rgba(255,255,255,0.06)", borderRadius: 8, padding: 3 }}>
          {LAYERS.map(L => (
            <button key={L.id} onClick={() => setOverlay(L.id)} title={L.full} aria-pressed={overlay === L.id}
              style={{ fontSize: 10, fontWeight: 600, padding: "3px 9px", borderRadius: 6, border: "none", cursor: "pointer", background: overlay === L.id ? "#fff" : "transparent", color: overlay === L.id ? "#0d1b2a" : "rgba(255,255,255,0.5)", transition: "all 0.12s" }}>
              {L.name}
            </button>
          ))}
        </div>

        <div style={{ width: 1, height: 20, background: "rgba(255,255,255,0.1)", marginLeft: 4, marginRight: 4 }} />

        {/* Toggles */}
        {[
          { label: "Compare",  active: compare,       set: () => setCompare(v => !v) },
          { label: "Sites",    active: showSites,     set: () => setShowSites(v => !v) },
          { label: "Projects", active: showProjects,  set: () => setShowProjects(v => !v) },
        ].map(btn => (
          <button key={btn.label} onClick={btn.set}
            style={{ fontSize: 10, fontWeight: 600, padding: "3px 9px", borderRadius: 6, border: `1px solid ${btn.active ? "rgba(255,255,255,0.3)" : "rgba(255,255,255,0.08)"}`, cursor: "pointer", background: btn.active ? "rgba(255,255,255,0.12)" : "transparent", color: btn.active ? "#fff" : "rgba(255,255,255,0.45)", transition: "all 0.12s" }}>
            {btn.label}
          </button>
        ))}

        <div style={{ width: 1, height: 20, background: "rgba(255,255,255,0.1)", marginLeft: 4, marginRight: 4 }} />

        {/* Time scrubber */}
        <div style={{ display: "flex", alignItems: "center", gap: 8, flex: 1 }}>
          <span style={{ fontSize: 10, fontWeight: 600, color: "rgba(255,255,255,0.5)", fontVariantNumeric: "tabular-nums", minWidth: 60 }}>{TIMELINE[timeIdx]}</span>
          <div style={{ flex: 1, position: "relative" }}>
            <input aria-label="Timeline month" type="range" min={0} max={TIMELINE.length - 1} value={timeIdx}
              onChange={e => setTimeIdx(parseInt(e.target.value))}
              style={{ width: "100%", accentColor: "oklch(0.78 0.13 220)" }} />
          </div>
          <button aria-label="Play timeline" style={{ width: 28, height: 28, borderRadius: 6, background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.08)", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
            <svg width="10" height="10" viewBox="0 0 24 24" fill="rgba(255,255,255,0.6)"><path d="M6 4 L 20 12 L 6 20 Z"/></svg>
          </button>
        </div>
      </div>
    </div>
  )
}
