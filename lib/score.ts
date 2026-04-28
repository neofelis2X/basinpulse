/**
 * Basin Health Score computation engine.
 *
 * Two modes:
 *   "hackathon" — 3-dimension satellite-only (Quantity 45 / Habitat 35 / Quality 20)
 *   "full"      — 5-dimension with modelled Withdrawal + Regulatory inputs
 *
 * All indicator values come from Sentinel-2 time-series statistics (NDWI, NDMI, NDVI)
 * plus optional ERA5 precipitation percentile. When live data are unavailable the
 * caller supplies synthetic values; the normalisation logic is identical either way.
 */

export type ScoringMode = "hackathon" | "full"

/** Raw satellite/climate inputs per basin or asset. */
export type SatelliteInputs = {
  // Quantity drivers (Sentinel-2 + ERA5)
  ndwiMean: number           // −1 to +1; surface water extent
  ndwiBaseline: number       // long-term mean NDWI for this basin
  ndmiMean: number           // −1 to +1; canopy/soil moisture proxy (B08−B11)/(B08+B11)
  precipPercentile: number   // 0–100; ERA5 percentile vs. climatology baseline

  // Quality drivers (Sentinel-2)
  b04Mean: number            // Red band mean reflectance (0–1); turbidity proxy
  b05b04Ratio: number        // B05/B04 red-edge ratio; Chl-a proxy
  ndwiMndwiDiff: number      // |NDWI − MNDWI|; spectral clarity divergence

  // Habitat drivers (Sentinel-2, riparian buffer)
  ndviRiparianMean: number   // −1 to +1; NDVI in 500 m riparian zone
  /** NDVI trend anomaly (negative = loss). Live CDSE: same calendar month vs prior years; else raw multi-window Δ. */
  ndviDelta3yr: number
  barePixelFraction: number  // 0–1; fraction of pixels with NDVI < 0.2

  // Sentinel-1 SAR (optional fusion layer)
  s1SoilMoisturePct?: number  // 0–100 normalised; derived from VV/VH backscatter

  // Sentinel-3 OLCI (optional fusion layer)
  s3ChlaMgl?: number          // µg/L; proper Chl-a retrieval (replaces B05/B04 proxy when present)

  // Full-mode only (modelled, not satellite-derived)
  withdrawalScore?: number   // 0–100; pre-computed extraction pressure score
  regulatoryScore?: number   // 0–100; pre-computed compliance score
}

export type ComputedSubScore = {
  score: number
  trend: number
  inputs: string[]
}

export type ComputedBHS = {
  quantity: ComputedSubScore
  quality: ComputedSubScore
  habitat: ComputedSubScore
  withdrawal?: ComputedSubScore
  regulatory?: ComputedSubScore
  bhs: number
  status: "green" | "amber" | "red"
  mode: ScoringMode
}

// ---------------------------------------------------------------------------
// Maths helpers
// ---------------------------------------------------------------------------

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v))
}

function linearMap(v: number, inLo: number, inHi: number, outLo: number, outHi: number): number {
  const t = (v - inLo) / (inHi - inLo)
  return clamp(outLo + t * (outHi - outLo), Math.min(outLo, outHi), Math.max(outLo, outHi))
}

function round1(v: number): number {
  return Math.round(v * 10) / 10
}

// ---------------------------------------------------------------------------
// Sub-score computation
// ---------------------------------------------------------------------------

function quantityScore(inp: SatelliteInputs): ComputedSubScore {
  // NDWI anomaly: how far current surface water is from the basin's long-term mean
  const anomalyRatio = inp.ndwiBaseline !== 0
    ? (inp.ndwiMean - inp.ndwiBaseline) / Math.abs(inp.ndwiBaseline)
    : 0
  const ndwiScore = clamp(50 + anomalyRatio * 200, 0, 100)

  // NDMI: drought < −0.15, normal 0–0.3, wet > 0.4
  const ndmiScore = linearMap(inp.ndmiMean, -0.15, 0.40, 0, 100)

  // ERA5 precipitation percentile: both extremes (drought <10, flood >90) are bad
  const precipScore = clamp(100 - Math.abs(inp.precipPercentile - 50) * 2, 0, 100)

  // S1 soil moisture: blend 50/50 with NDMI when available
  let moistureScore = ndmiScore
  const moistureInputs: string[] = [`NDMI ${inp.ndmiMean.toFixed(3)} → ${ndmiScore.toFixed(0)}/100`]
  if (inp.s1SoilMoisturePct !== undefined) {
    moistureScore = 0.50 * ndmiScore + 0.50 * inp.s1SoilMoisturePct
    moistureInputs.push(`S1 SAR soil moisture ${inp.s1SoilMoisturePct.toFixed(0)}/100 (fused)`)
  }

  const score = round1(0.50 * ndwiScore + 0.30 * moistureScore + 0.20 * precipScore)

  return {
    score,
    trend: 0,
    inputs: [
      `NDWI ${inp.ndwiMean.toFixed(3)} (baseline ${inp.ndwiBaseline.toFixed(3)}) → ${ndwiScore.toFixed(0)}/100`,
      ...moistureInputs,
      `Precip percentile ${inp.precipPercentile.toFixed(0)}th → ${precipScore.toFixed(0)}/100`,
    ],
  }
}

function qualityScore(inp: SatelliteInputs): ComputedSubScore {
  // Turbidity proxy: B04 (Red) reflectance — higher = more turbid
  const turbScore = clamp(100 - linearMap(inp.b04Mean, 0.01, 0.15, 0, 100), 0, 100)

  // Chl-a: use S3 OLCI retrieval when available, otherwise S2 B05/B04 proxy
  let chlaScore: number
  let chlaInput: string
  if (inp.s3ChlaMgl !== undefined) {
    // S3 OLCI: <5 µg/L oligotrophic (excellent), >50 µg/L bloom (very poor)
    chlaScore = clamp(100 - linearMap(inp.s3ChlaMgl, 2, 50, 0, 100), 0, 100)
    chlaInput = `S3 OLCI Chl-a ${inp.s3ChlaMgl.toFixed(1)} µg/L → ${chlaScore.toFixed(0)}/100`
  } else {
    chlaScore = clamp(100 - linearMap(inp.b05b04Ratio, 0.8, 2.8, 0, 100), 0, 100)
    chlaInput = `B05/B04 ratio ${inp.b05b04Ratio.toFixed(2)} → Chl-a proxy ${chlaScore.toFixed(0)}/100`
  }

  // Spectral clarity: NDWI − MNDWI divergence; near zero = optically clean water
  const clarityScore = clamp(100 - inp.ndwiMndwiDiff * 500, 0, 100)

  const score = round1(0.40 * turbScore + 0.35 * chlaScore + 0.25 * clarityScore)

  return {
    score,
    trend: 0,
    inputs: [
      `B04 reflectance ${inp.b04Mean.toFixed(3)} → turbidity ${turbScore.toFixed(0)}/100`,
      chlaInput,
      `|NDWI−MNDWI| ${inp.ndwiMndwiDiff.toFixed(3)} → clarity ${clarityScore.toFixed(0)}/100`,
    ],
  }
}

function habitatScore(inp: SatelliteInputs): ComputedSubScore {
  // --- Riparian NDVI mean (weight 0.50) ---
  // 0.10 = bare/degraded riparian zone; 0.75 = healthy gallery forest / dense shrub.
  // Values above 0.75 exist (tropical) but are saturated at 100.
  const ndviScore = linearMap(inp.ndviRiparianMean, 0.10, 0.75, 0, 100)

  // --- NDVI trend (weight 0.30) — live: seasonal same-month vs prior years; demo: static Δ ---
  // Asymmetric, anchored at 60 for stable (delta = 0) ecosystems.
  // Rationale: a stable riparian zone is genuinely healthy — it should score
  // above the amber threshold (45), not at neutral 50.
  // Loss  [−0.20 → 0]:   score [0 → 60]   (−0.20 = irreversible deforestation)
  // Recovery [0 → +0.20]: score [60 → 100] (rewarded but rare in practice)
  const trendScore = inp.ndviDelta3yr < 0
    ? linearMap(inp.ndviDelta3yr, -0.20, 0, 0, 60)
    : linearMap(inp.ndviDelta3yr,  0, 0.20, 60, 100)

  // --- Bare pixel fraction / land cover change (weight 0.20) ---
  // Piecewise linear scale calibrated to riparian ecology:
  //   <2%  : pristine / minor edge effects → 88–100
  //   2–5% : noticeable clearance → 70–88
  //   5–10%: significant degradation → 45–70
  //   10–20%: severe, likely legal or large-scale clearing → 10–45
  //   >20% : very high bare proxy (cropland / large bbox) → 0–10, stretched to 60% so
  //   intensively agricultural catchments are not all pinned at 0/100 (was 20–40%).
  const bpct = inp.barePixelFraction * 100
  const deforestScore = bpct <=  2 ? linearMap(bpct,  0,  2, 100, 88)
                      : bpct <=  5 ? linearMap(bpct,  2,  5,  88, 70)
                      : bpct <= 10 ? linearMap(bpct,  5, 10,  70, 45)
                      : bpct <= 20 ? linearMap(bpct, 10, 20,  45, 10)
                      :              clamp(linearMap(bpct, 20, 60, 10,  0), 0, 100)

  const score = round1(0.50 * ndviScore + 0.30 * trendScore + 0.20 * deforestScore)

  return {
    score,
    trend: 0,
    inputs: [
      `Riparian NDVI ${inp.ndviRiparianMean.toFixed(3)} → ${ndviScore.toFixed(0)}/100`,
      `Seasonal NDVI Δ ${inp.ndviDelta3yr >= 0 ? "+" : ""}${inp.ndviDelta3yr.toFixed(3)} → ${trendScore.toFixed(0)}/100 (stable=60)`,
      `Bare fraction ${bpct.toFixed(1)}% → ${deforestScore.toFixed(0)}/100`,
    ],
  }
}

// ---------------------------------------------------------------------------
// BHS status thresholds
// ---------------------------------------------------------------------------

function bhsStatus(score: number, mode: ScoringMode): "green" | "amber" | "red" {
  if (mode === "hackathon") {
    if (score >= 70) return "green"
    if (score >= 45) return "amber"
    return "red"
  }
  // Full product thresholds
  if (score >= 70) return "green"
  if (score >= 55) return "amber"
  return "red"
}

// ---------------------------------------------------------------------------
// Main entry point
// ---------------------------------------------------------------------------

export type ComputeBHSOptions = {
  /**
   * When set (e.g. early vs recent satellite windows), sub-index trends are
   * score deltas (recent − prior) so positive always means improving.
   */
  priorInputs?: SatelliteInputs
}

function applySubScoreTrends(
  current: { quantity: ComputedSubScore; quality: ComputedSubScore; habitat: ComputedSubScore },
  priorInputs: SatelliteInputs | undefined,
  inputs: SatelliteInputs,
): { quantity: ComputedSubScore; quality: ComputedSubScore; habitat: ComputedSubScore } {
  if (priorInputs) {
    const q0 = quantityScore(priorInputs)
    const ql0 = qualityScore(priorInputs)
    const h0 = habitatScore(priorInputs)
    return {
      quantity: { ...current.quantity, trend: round1(current.quantity.score - q0.score) },
      quality: { ...current.quality, trend: round1(current.quality.score - ql0.score) },
      habitat: { ...current.habitat, trend: round1(current.habitat.score - h0.score) },
    }
  }
  return {
    quantity: { ...current.quantity, trend: 0 },
    quality: { ...current.quality, trend: 0 },
    habitat: {
      ...current.habitat,
      trend: round1(inputs.ndviDelta3yr * 50),
    },
  }
}

/** Weighted net change in BHS (pts) from sub-index trends; matches `computeBHS` mode weights. */
export function compositeBHSTrend(computed: ComputedBHS): number {
  if (computed.mode === "hackathon") {
    return round1(
      computed.quantity.trend * 0.45 +
      computed.habitat.trend * 0.35 +
      computed.quality.trend * 0.20,
    )
  }
  return round1(
    computed.quantity.trend * 0.30 +
    computed.quality.trend * 0.25 +
    computed.habitat.trend * 0.20 +
    (computed.withdrawal?.trend ?? 0) * 0.15 +
    (computed.regulatory?.trend ?? 0) * 0.10,
  )
}

export function computeBHS(
  inputs: SatelliteInputs,
  mode: ScoringMode = "hackathon",
  opts?: ComputeBHSOptions,
): ComputedBHS {
  let quantity = quantityScore(inputs)
  let quality = qualityScore(inputs)
  let habitat = habitatScore(inputs)
  ;({ quantity, quality, habitat } = applySubScoreTrends(
    { quantity, quality, habitat },
    opts?.priorInputs,
    inputs,
  ))

  let bhs: number
  let withdrawal: ComputedSubScore | undefined
  let regulatory: ComputedSubScore | undefined

  if (mode === "hackathon") {
    bhs = round1(quantity.score * 0.45 + habitat.score * 0.35 + quality.score * 0.20)
  } else {
    const wScore = inputs.withdrawalScore ?? 50
    const rScore = inputs.regulatoryScore ?? 50
    withdrawal = { score: wScore, trend: 0, inputs: ["Modelled extraction pressure (static)"] }
    regulatory = { score: rScore, trend: 0, inputs: ["Framework compliance assessment (static)"] }
    bhs = round1(
      quantity.score * 0.30 +
      quality.score  * 0.25 +
      habitat.score  * 0.20 +
      wScore         * 0.15 +
      rScore         * 0.10,
    )
  }

  return {
    quantity,
    quality,
    habitat,
    ...(withdrawal ? { withdrawal } : {}),
    ...(regulatory ? { regulatory } : {}),
    bhs,
    status: bhsStatus(bhs, mode),
    mode,
  }
}

// ---------------------------------------------------------------------------
// Synthetic demo inputs — realistic per basin, seeded for reproducibility.
// Replace with live CDSE + CDS values post-hackathon.
// ---------------------------------------------------------------------------

const DEMO_INPUTS: Record<string, SatelliteInputs> = {
  donana: {
    ndwiMean: -0.04,        // Very low surface water (heavily depleted)
    ndwiBaseline: 0.18,     // Historical wetland baseline
    ndmiMean: -0.08,        // Dry soils
    precipPercentile: 11,   // Near-drought precipitation
    b04Mean: 0.11,          // High Red reflectance → turbid
    b05b04Ratio: 2.1,       // Elevated algal-bloom signal
    ndwiMndwiDiff: 0.14,    // Poor spectral clarity
    ndviRiparianMean: 0.27, // Sparse riparian vegetation
    ndviDelta3yr: -0.13,    // Sharp 3-year decline
    barePixelFraction: 0.18,// Significant bare-soil exposure
    s1SoilMoisturePct: 18,  // Sentinel-1 SAR: very dry soils
    s3ChlaMgl: 28.4,        // Sentinel-3 OLCI: eutrophic conditions (Guadalquivir)
    withdrawalScore: 22,
    regulatoryScore: 51,
  },
  po: {
    ndwiMean: 0.05,           // Below-baseline surface water (drought years 2022-2024)
    ndwiBaseline: 0.12,       // Historical Po surface-water reference
    ndmiMean: 0.08,           // Moderate soil moisture; reduced in summer drought
    precipPercentile: 28,     // Below-average precipitation signal
    b04Mean: 0.06,            // Moderate Red reflectance
    b05b04Ratio: 1.4,         // Slightly elevated Chl-a proxy (Po Delta eutrophication)
    ndwiMndwiDiff: 0.07,      // Some spectral divergence (mixed land/water)
    ndviRiparianMean: 0.42,   // Moderate riparian NDVI (Po Valley woodland patches)
    ndviDelta3yr: -0.07,      // Gradual 3-year NDVI decline
    barePixelFraction: 0.09,  // Elevated bare soil in drought summers
    s1SoilMoisturePct: 34,    // Sentinel-1 SAR: moderate soil moisture
    s3ChlaMgl: 12.6,          // Sentinel-3 OLCI: mesotrophic (Po Delta)
    withdrawalScore: 48,
    regulatoryScore: 67,
  },
  danube: {
    ndwiMean: 0.08,           // Moderate surface water in the Pannonian section
    ndwiBaseline: 0.11,       // Historical Danube baseline
    ndmiMean: 0.15,           // Reasonable soil moisture; degrading in drought years
    precipPercentile: 38,     // Slightly below average precipitation
    b04Mean: 0.05,            // Moderate Red reflectance (agricultural runoff)
    b05b04Ratio: 1.35,        // Moderate Chl-a proxy (eutrophication from agriculture)
    ndwiMndwiDiff: 0.05,      // Moderate spectral divergence
    ndviRiparianMean: 0.48,   // Good riparian NDVI (Tisza restoration zones)
    ndviDelta3yr: -0.04,      // Slow 3-year NDVI decline
    barePixelFraction: 0.07,  // Modest bare-soil fraction (cropland mosaics)
    s1SoilMoisturePct: 46,    // Sentinel-1 SAR: adequate soil moisture
    s3ChlaMgl: 9.2,           // Sentinel-3 OLCI: mesotrophic (Iron Gates reservoir)
    withdrawalScore: 57,
    regulatoryScore: 72,
  },
  ebro: {
    ndwiMean: 0.03,           // Low surface water (heavily extracted basin)
    ndwiBaseline: 0.09,       // Historical Ebro surface-water reference
    ndmiMean: -0.02,          // Dry soils; semi-arid middle basin
    precipPercentile: 22,     // Below-average precipitation (Mediterranean drought)
    b04Mean: 0.08,            // Moderate Red reflectance (sediment load)
    b05b04Ratio: 1.5,         // Elevated Chl-a proxy (Ebro Delta salinity/algae)
    ndwiMndwiDiff: 0.09,      // Higher spectral divergence (dry mixed landscape)
    ndviRiparianMean: 0.35,   // Lower riparian NDVI (semi-arid degradation)
    ndviDelta3yr: -0.09,      // Significant 3-year NDVI decline
    barePixelFraction: 0.14,  // High bare-pixel fraction (dry steppe landscape)
    s1SoilMoisturePct: 22,    // Sentinel-1 SAR: very dry (semi-arid stress)
    s3ChlaMgl: 14.8,          // Sentinel-3 OLCI: mesotrophic-eutrophic (Delta algae)
    withdrawalScore: 38,
    regulatoryScore: 64,
  },
  rhine: {
    ndwiMean: 0.14,
    ndwiBaseline: 0.18,
    ndmiMean: 0.20,
    precipPercentile: 42,
    b04Mean: 0.04,
    b05b04Ratio: 1.1,
    ndwiMndwiDiff: 0.03,
    ndviRiparianMean: 0.58,
    ndviDelta3yr: -0.02,
    barePixelFraction: 0.04,
    s1SoilMoisturePct: 58,    // Sentinel-1 SAR: good soil moisture
    s3ChlaMgl: 6.4,           // Sentinel-3 OLCI: oligotrophic-mesotrophic (clean Rhine)
    withdrawalScore: 69,
    regulatoryScore: 82,
  },
}

export function getDemoInputs(basinId: string): SatelliteInputs | undefined {
  return DEMO_INPUTS[basinId]
}
