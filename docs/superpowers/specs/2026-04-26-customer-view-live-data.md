# Customer View — Live Data Plumbing

**Date:** 2026-04-26
**Scope:** Replace mock/hardcoded data in `/client/[basinId]` with real satellite-derived values.

---

## Problem

The customer view (`BasinClientView`) fetches a live score via `useLiveScoreAutoRefresh` and the `/api/score/[basinId]` endpoint, but most of the UI still reads from the static `basins.ts` file or hardcoded arrays:

- Main BHS score and sub-score bars use `basin.score` / `basin.subIndices` (static)
- Sub-score sparklines ("15 months") are hardcoded arrays
- Trends panel sparklines are linear ramps interpolated from a single input snapshot
- STEWARDSHIP data is hardcoded for 3 basins (kept static — contract data, no satellite source)

---

## Design

### 1. API: Add `historicalSubScores` to `LiveScoreResponse`

**File:** `lib/live-score.ts`

Add a new field to `LiveScoreResponse`:

```ts
historicalSubScores: Array<{
  date: string       // "YYYY-MM-DD" (interval start)
  quantity: number   // 0-100
  quality: number    // 0-100
  habitat: number    // 0-100
}>
```

In `getLiveScoreForBasin`, after the CDSE stats call succeeds, iterate `stats.data` interval-by-interval. For each interval:
1. Call `inputsForInterval(row, fallback)` — a new helper that builds a `SatelliteInputs` from a single `StatsResponse["data"][number]`, falling back per-field to the demo inputs when a band is missing
2. Call `computeBHS(intervalInputs, "hackathon")`
3. Push `{ date: row.interval.from.slice(0, 10), quantity, quality, habitat }`

When CDSE is not configured or fails, `historicalSubScores` is an empty array — the UI falls back gracefully.

### 2. UI: Wire main score display to live data

**File:** `components/client/basin-client-view.tsx` — `HealthPanel`

Replace static reads with live-first pattern:

| Currently reads | Becomes |
|---|---|
| `basin.score` | `liveScore?.headline.score ?? basin.score` |
| `basin.status` | `liveScore?.headline.status ?? basin.status` |
| `basin.trend` | `liveScore?.headline.trend ?? basin.trend` |
| `basin.subIndices` (for sub3 bars) | `liveScore?.subIndices ?? basin.subIndices` |

### 3. UI: Replace hardcoded sparklines with interval data

**File:** `components/client/basin-client-view.tsx` — `HealthPanel`

Replace `sparkData` constant with a derived value:

```ts
const hist = liveScore?.historicalSubScores ?? []
const sparkData = hist.length >= 3
  ? {
      quantity: hist.map(h => h.quantity),
      quality:  hist.map(h => h.quality),
      habitat:  hist.map(h => h.habitat),
    }
  : {
      // existing hardcoded fallback arrays
      quantity: [78,76,...],
      quality:  [62,64,...],
      habitat:  [70,69,...],
    }
```

The sparkline label changes from "15 months" to `${hist.length} intervals · 30d` when live data is present.

### 4. UI: Replace trend ramps with real interval data

**File:** `components/client/basin-client-view.tsx` — `buildTrends` / `TrendsPanel`

When `historicalSubScores` is available (passed from `liveScore`), `buildTrends` reads:
- NDWI series → `liveScore.qualitySeries` already has per-interval data (turbidity/chla); sub-score history adds quantity/habitat
- Replace `ramp(a, b, n)` calls with `hist.map(h => h.quantity)` etc.
- Source label changes from `"Sentinel-2"` to `"Sentinel-2 · 30d intervals"`

`buildTrends` signature changes to accept `historicalSubScores` alongside `inputs`.

---

## Out of scope

- STEWARDSHIP panel — partnership/contract data, no satellite source; stays hardcoded
- `basin.assets` / SitesPanel — asset registry, not satellite-derived; stays in `basins.ts`
- ERA5 precipitation — already marked as placeholder in the API; no change
- New API route — all changes are within the existing `/api/score/[basinId]` response

---

## Fallback contract

Every data substitution uses `liveScore?.x ?? basin.x` or `hist.length >= 3 ? live : hardcoded`. The view must never break when `liveScore` is undefined or CDSE is not configured.
