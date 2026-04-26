# Customer View — Live Data Plumbing Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace every hardcoded/demo value in the `/client/[basinId]` customer view with live satellite-derived data, falling back to static values gracefully when CDSE is not configured.

**Architecture:** Extend `LiveScoreResponse` with `historicalSubScores` (per-interval BHS) computed from the CDSE stats data that is already fetched. The UI reads live values first, falls back to static basins data or hardcoded arrays only when live data is absent.

**Tech Stack:** Next.js 15, TypeScript, Sentinel-2 via CDSE Statistical API, `lib/live-score.ts`, `components/client/basin-client-view.tsx`

---

## Files

| Action | File | What changes |
|--------|------|--------------|
| Modify | `lib/live-score.ts` | Add `HistoricalSubScore` type, `historicalSubScores` field on `LiveScoreResponse`, `inputsForInterval` helper, `buildHistoricalSubScores` helper; wire into `getLiveScoreForBasin` |
| Modify | `components/client/basin-client-view.tsx` | `HealthPanel`: use live score + sub-indices + sparklines from hist; `buildTrends`: accept hist and return real series; `TrendsPanel`: pass hist |

---

## Task 1: Add `HistoricalSubScore` type and field to `LiveScoreResponse`

**Files:**
- Modify: `lib/live-score.ts`

- [ ] **Step 1: Add the type after the `QualitySeriesPoint` type (line ~80)**

Find the `QualitySeriesPoint` type block and add immediately after it:

```ts
export type HistoricalSubScore = {
  date: string      // "YYYY-MM-DD" — interval start date
  quantity: number  // 0-100
  quality: number   // 0-100
  habitat: number   // 0-100
}
```

- [ ] **Step 2: Add `historicalSubScores` field to `LiveScoreResponse`**

In the `LiveScoreResponse` type, after the `qualitySeries` field, add:

```ts
  historicalSubScores: HistoricalSubScore[]
```

- [ ] **Step 3: Verify TypeScript compiles after type changes**

```bash
cd /Users/fathyshalaby/basinpulse-environmental-intelligence
npx tsc --noEmit 2>&1 | head -30
```

Expected: errors only in pre-existing files (not `live-score.ts`). The new field will cause a type error in `getLiveScoreForBasin`'s return statement — that's intentional, fixed in Task 2.

- [ ] **Step 4: Commit**

```bash
git add lib/live-score.ts
git commit -m "feat: add HistoricalSubScore type and field to LiveScoreResponse"
```

---

## Task 2: Add `inputsForInterval` and `buildHistoricalSubScores` helpers

**Files:**
- Modify: `lib/live-score.ts`

- [ ] **Step 1: Add `inputsForInterval` helper after the `readMean` function**

Find `function readMean(...)` and add immediately after its closing brace:

```ts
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
    ndwiMean:          ndwi,
    ndwiBaseline:      fallback.ndwiBaseline,
    ndmiMean:          ndmi,
    b04Mean:           b04,
    b05b04Ratio:       chla,
    ndwiMndwiDiff:     round4(Math.abs(ndwi - mndwi)),
    ndviRiparianMean:  ndvi,
    ndviDelta3yr:      fallback.ndviDelta3yr,
    barePixelFraction: bare,
  }
}
```

- [ ] **Step 2: Add `buildHistoricalSubScores` helper after `inputsForInterval`**

```ts
function buildHistoricalSubScores(
  stats: StatsResponse,
  fallback: SatelliteInputs,
): HistoricalSubScore[] {
  return stats.data
    .filter(row => (readMean(row, "ndwi") ?? null) !== null)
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
```

- [ ] **Step 3: Check TypeScript compiles**

```bash
npx tsc --noEmit 2>&1 | grep "live-score.ts"
```

Expected: no errors in `live-score.ts`.

- [ ] **Step 4: Commit**

```bash
git add lib/live-score.ts
git commit -m "feat: add inputsForInterval and buildHistoricalSubScores helpers"
```

---

## Task 3: Wire `historicalSubScores` into `getLiveScoreForBasin`

**Files:**
- Modify: `lib/live-score.ts`

- [ ] **Step 1: Hoist `stats` variable above the `if (isCdseConfigured())` block**

Locate `if (isCdseConfigured()) {` and the `let qualitySeries: QualitySeriesPoint[] = []` line just above it. Add a `stats` variable alongside `qualitySeries`:

```ts
  let qualitySeries: QualitySeriesPoint[] = []
  let historicalSubScores: HistoricalSubScore[] = []
  let cdseStats: StatsResponse | null = null
```

- [ ] **Step 2: Assign `cdseStats` inside the try block and call `buildHistoricalSubScores`**

Inside the `try` block, after `const stats = await getStatistics({...})`, replace the existing `const stats` assignment with `cdseStats`:

```ts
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
      inputs = aggregateStatsToInputs(cdseStats, demoInputs)
      qualitySeries = statsToQualitySeries(cdseStats)
      historicalSubScores = buildHistoricalSubScores(cdseStats, demoInputs)
      sourceMode = "live_cdse"
```

- [ ] **Step 3: Add `historicalSubScores` to the return object**

In the `return { ... }` block at the end of `getLiveScoreForBasin`, add after `qualitySeries`:

```ts
    historicalSubScores,
```

- [ ] **Step 4: Verify TypeScript compiles clean**

```bash
npx tsc --noEmit 2>&1 | head -30
```

Expected: zero new errors. Pre-existing errors (if any) are unchanged.

- [ ] **Step 5: Commit**

```bash
git add lib/live-score.ts
git commit -m "feat: compute and return historicalSubScores in getLiveScoreForBasin"
```

---

## Task 4: Wire live score into HealthPanel main display

**Files:**
- Modify: `components/client/basin-client-view.tsx`

- [ ] **Step 1: Replace static `basin.*` reads with live-first pattern in `HealthPanel`**

Locate `function HealthPanel({ basin, liveScore }` (~line 237). Replace the `sub3` derivation and `sparkData` block:

**Current code (lines ~238-245):**
```ts
  const sub3 = basin.subIndices.filter(s => ["quantity","quality","habitat"].includes(s.key))
  const sparkData: Record<string, number[]> = {
    quantity: [78,76,72,70,68,65,62,60,62,60,58,56,58,sub3.find(s=>s.key==="quantity")?.score??58],
    quality:  [62,64,66,68,70,68,70,72,71,73,71,72,71,72,sub3.find(s=>s.key==="quality")?.score??71],
    habitat:  [70,69,68,67,66,65,65,64,64,63,63,62,62,63,sub3.find(s=>s.key==="habitat")?.score??63],
  }
```

**Replace with:**
```ts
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
```

- [ ] **Step 2: Replace `basin.score`, `basin.status`, `basin.trend` with live-first reads**

Still in `HealthPanel`, find the JSX block that renders the big score number. It references `basin.score`, `basin.status`, `basin.trend`. Replace:

```ts
  const displayScore  = liveScore?.headline.score  ?? basin.score
  const displayStatus = liveScore?.headline.status ?? basin.status
  const displayTrend  = liveScore?.headline.trend  ?? basin.trend
  const sc = RAG_COLOR[displayStatus]
```

Then update the JSX to use `displayScore`, `displayStatus`, `displayTrend`, `sc` in place of the original `basin.*` and `RAG_COLOR[basin.status]` references within `HealthPanel`.

Specifically:
- `{basin.score}` → `{displayScore}`
- `RAG_LABEL[basin.status]` → `RAG_LABEL[displayStatus]`
- `basin.trend < 0` → `displayTrend < 0`
- `basin.trend > 0 ? "+" : ""}${basin.trend}` → `displayTrend > 0 ? "+" : ""}${displayTrend}`

- [ ] **Step 3: Replace "15 months" label with dynamic `sparkLabel`**

Find the sparklines section header `<span>Sub-score trajectories</span><span ... >15 months</span>` and change the right span to:

```tsx
<span style={{ textTransform: "none", letterSpacing: 0, fontWeight: 400 }}>{sparkLabel}</span>
```

- [ ] **Step 4: Verify TypeScript compiles**

```bash
npx tsc --noEmit 2>&1 | grep "basin-client-view"
```

Expected: no errors (or only pre-existing ones unrelated to today's changes).

- [ ] **Step 5: Commit**

```bash
git add components/client/basin-client-view.tsx
git commit -m "feat: HealthPanel reads live score, sub-indices, and real sparklines"
```

---

## Task 5: Replace TrendsPanel ramps with real interval series

**Files:**
- Modify: `components/client/basin-client-view.tsx`

- [ ] **Step 1: Update `buildTrends` signature to accept `historicalSubScores`**

Locate `function buildTrends(basinId: string, inputs?: SatelliteInputs)` (~line 104). Replace the entire function with:

```ts
function buildTrends(
  basinId: string,
  inputs?: SatelliteInputs,
  hist?: HistoricalSubScore[],
) {
  if (hist && hist.length >= 3) {
    return [
      { name: "Quantity score",   vals: hist.map(h => h.quantity), unit: "score", color: "oklch(0.55 0.10 220)", src: "Sentinel-2 · 30d intervals" },
      { name: "Habitat score",    vals: hist.map(h => h.habitat),  unit: "score", color: "oklch(0.42 0.10 145)", src: "Sentinel-2 · 30d intervals" },
      { name: "Quality score",    vals: hist.map(h => h.quality),  unit: "score", color: "oklch(0.45 0.13 75)",  src: "Sentinel-2 · 30d intervals" },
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
```

- [ ] **Step 2: Add the `HistoricalSubScore` import reference**

`HistoricalSubScore` is defined in `lib/live-score.ts`. It's already available on `liveScore` (type `LiveScoreResponse`), but the function signature needs the type. Add it to the import at line 8:

```ts
import { formatLiveScoreSourceLabel, type LiveScoreResponse, type HistoricalSubScore } from "@/lib/live-score"
```

- [ ] **Step 3: Update `TrendsPanel` to pass `hist` to `buildTrends`**

Locate `function TrendsPanel({ basin, liveScore }...)` and replace the `const series` line and subtitle:

```ts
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
```

Then update the header JSX to use `dateLabel` and `sourceNote`:

```tsx
        <div style={S.railH}><span>Multi-year trajectories</span><span style={{ textTransform: "none", letterSpacing: 0, fontWeight: 400 }}>{dateLabel}</span></div>
        <div style={{ fontSize: 11, color: INK[3] }}>{sourceNote}</div>
```

- [ ] **Step 4: Fix the value format for "score" unit**

The existing `last.toFixed(...)` call uses `s.unit === "%" || s.unit === "mm" ? 0 : 2` — scores should also be integers. Update to:

```tsx
{last.toFixed(s.unit === "%" || s.unit === "mm" || s.unit === "score" ? 0 : 2)}{s.unit !== "idx" && s.unit !== "score" ? " " + s.unit : ""}
```

- [ ] **Step 5: Verify TypeScript compiles**

```bash
npx tsc --noEmit 2>&1 | grep "basin-client-view"
```

Expected: no errors.

- [ ] **Step 6: Commit**

```bash
git add components/client/basin-client-view.tsx
git commit -m "feat: TrendsPanel uses real 30d interval sub-scores when live data available"
```

---

## Task 6: Smoke-test the full flow

- [ ] **Step 1: Start the dev server**

```bash
bun dev
```

- [ ] **Step 2: Open the customer view for Doñana**

Navigate to: `http://localhost:3000/client/donana`

- [ ] **Step 3: Verify Health tab**

- Main score number matches what `/api/score/donana` returns at `headline.score`
- Sub-score bars update when the live score loads (watch the badge change from "Baseline" to "Live CDSE" or "Baseline inputs")
- Sparkline label shows "N intervals · 30d" (not "15 months") if CDSE is configured, or "15 months" if not

- [ ] **Step 4: Verify Trends tab**

- When CDSE is configured: series names show "Quantity score", "Habitat score", "Quality score" and source label says "Sentinel-2 · 30d intervals"
- When CDSE is not configured: original NDWI/NDVI ramp series appear unchanged

- [ ] **Step 5: Hit the score API directly to confirm the new field**

```bash
curl -s http://localhost:3000/api/score/donana | jq '{historicalSubScores: .historicalSubScores | length, first: .historicalSubScores[0]}'
```

Expected (with CDSE configured):
```json
{
  "historicalSubScores": 36,
  "first": { "date": "2023-04-01", "quantity": 61, "quality": 72, "habitat": 58 }
}
```

Expected (without CDSE): `{ "historicalSubScores": 0, "first": null }`

- [ ] **Step 6: Final commit**

```bash
git add -A
git commit -m "feat: customer view fully wired to live satellite data"
```
