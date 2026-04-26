/**
 * Basin & asset definitions.
 *
 * Each basin has a coarse bounding box (used for portfolio-level imagery)
 * and one or more enterprise assets (e.g. ports, factories, dams) with
 * tighter bounding boxes (used for asset-level pixel verification).
 *
 * Bounding boxes are [minLon, minLat, maxLon, maxLat] in EPSG:4326.
 *
 * Basin Health Score (BHS) sub-indices (0-100):
 *   - quantity     : surface water extent vs. baseline (NDWI / MNDWI driven)
 *   - quality      : turbidity / chlorophyll / sediment proxies
 *   - habitat      : riparian vegetation health (NDVI driven)
 *   - withdrawal   : modelled extraction pressure
 *   - regulatory   : compliance with local frameworks (CSRD/CSDDD/SBTN/TNFD)
 */

import type { BBox } from "./cdse"

export type RagStatus = "green" | "amber" | "red"

export type SubIndex = {
  key: "quantity" | "quality" | "habitat" | "withdrawal" | "regulatory"
  label: string
  score: number // 0-100
  /** Sub-index score change (pts). Live: recent − early satellite windows; baseline-only: habitat uses NDVI Δ proxy, quantity/quality 0. */
  trend: number
  description: string
}

export type Asset = {
  id: string
  name: string
  type: "port" | "factory" | "dam" | "agriculture" | "mine" | "datacenter"
  basinId: string
  /** Owner / operator. */
  operator: string
  /** Tighter bbox around the asset for high-res evalscripts. */
  bbox: BBox
  /** Approximate centre point [lon, lat] for the marker. */
  center: [number, number]
  /** Annual volumetric water risk exposure (USD millions, illustrative). */
  exposureUsdM: number
  /** Frameworks this asset falls under. */
  frameworks: Array<"CSRD" | "CSDDD" | "SBTN" | "TNFD" | "CDP">
  /** RAG status driven by latest BHS. */
  status: RagStatus
  /** Latest health score 0-100. */
  score: number
  /** Galileo/EGNOS positioning metadata — present when asset coordinates are EGNOS-certified. */
  galileo?: { enhanced: boolean; positionAccuracyM: number; certifiedAt: string }
}

export type Basin = {
  id: string
  name: string
  region: string
  /** Country ISO codes the basin spans. */
  countries: string[]
  /** Basin bounding box. */
  bbox: BBox
  /** Approximate centroid [lon, lat]. */
  center: [number, number]
  /** Surface area km². */
  areaKm2: number
  /** Population (millions) within the basin. */
  populationM: number
  /** Aggregate Basin Health Score 0-100. */
  score: number
  /** RAG derived from score thresholds. */
  status: RagStatus
  /** Weighted net BHS trend (pts) from sub-indices; live scores use composite of windowed satellite deltas. */
  trend: number
  /** Number of customer assets exposed. */
  assetCount: number
  /** Sub-index breakdown. */
  subIndices: SubIndex[]
  /** Assets located in this basin. */
  assets: Asset[]
  /** Notable hazards / signals to surface in the dashboard. */
  signals: Array<{ kind: "drought" | "flood" | "pollution" | "regulatory"; summary: string; date: string }>
}

export const BASINS: Basin[] = [
  {
    id: "rhine",
    name: "Rhine Basin",
    region: "Western Europe",
    countries: ["CH", "DE", "FR", "NL"],
    bbox: [5.5, 47.0, 9.5, 52.0],
    center: [7.5, 50.0],
    areaKm2: 198_735,
    populationM: 58.0,
    score: 71,
    status: "amber",
    trend: -3,
    assetCount: 2,
    subIndices: [
      { key: "quantity", label: "Water quantity", score: 64, trend: -6, description: "Discharge below 10-yr median at Lobith gauge; low-flow risk for navigation Q3." },
      { key: "quality", label: "Water quality", score: 78, trend: 1, description: "Chlorophyll-a within range; localised PFAS exceedances near industrial corridors." },
      { key: "habitat", label: "Riparian habitat", score: 74, trend: -2, description: "NDVI stable in the upper basin; degradation in the delta floodplain." },
      { key: "withdrawal", label: "Withdrawal pressure", score: 69, trend: -4, description: "Cooling-water demand rising with thermal generation fleet." },
      { key: "regulatory", label: "Regulatory alignment", score: 82, trend: 2, description: "Strong CSRD readiness; CSDDD value-chain mapping in progress." },
    ],
    signals: [
      { kind: "drought", summary: "Low-flow advisory issued for middle Rhine — barge load restrictions likely.", date: "2025-08-12" },
      { kind: "regulatory", summary: "CSRD water-use disclosure window opens for FY25 reporters.", date: "2025-09-01" },
    ],
    assets: [
      {
        id: "rotterdam-port",
        name: "Port of Rotterdam — Maasvlakte",
        type: "port",
        basinId: "rhine",
        operator: "Port of Rotterdam Authority",
        bbox: [4.02, 51.94, 4.18, 52.00],
        center: [4.1, 51.97],
        exposureUsdM: 420,
        frameworks: ["CSRD", "CSDDD", "TNFD"],
        status: "amber",
        score: 68,
      },
      {
        id: "duisburg-port",
        name: "Duisburg Inland Port",
        type: "port",
        basinId: "rhine",
        operator: "duisport AG",
        bbox: [6.70, 51.43, 6.78, 51.47],
        center: [6.74, 51.45],
        exposureUsdM: 180,
        frameworks: ["CSRD", "TNFD"],
        status: "red",
        score: 54,
      },
    ],
  },
  {
    id: "murray-darling",
    name: "Murray-Darling Basin",
    region: "South-East Australia",
    countries: ["AU"],
    bbox: [138.0, -38.0, 152.0, -24.0],
    center: [145.0, -33.0],
    areaKm2: 1_059_000,
    populationM: 2.3,
    score: 49,
    status: "red",
    trend: -8,
    assetCount: 1,
    subIndices: [
      { key: "quantity", label: "Water quantity", score: 38, trend: -12, description: "Menindee Lakes at 41% capacity; long-tail drought signal across Darling tributaries." },
      { key: "quality", label: "Water quality", score: 52, trend: -5, description: "Recurrent algal blooms; salinity intrusion in lower Murray." },
      { key: "habitat", label: "Riparian habitat", score: 58, trend: -3, description: "River red gum stress visible in NDVI anomaly maps." },
      { key: "withdrawal", label: "Withdrawal pressure", score: 41, trend: -9, description: "Irrigation allocations exceed sustainable diversion limits in 4 of 23 catchments." },
      { key: "regulatory", label: "Regulatory alignment", score: 56, trend: 0, description: "Basin Plan compliance reporting unchanged; SBTN water targets pending." },
    ],
    signals: [
      { kind: "drought", summary: "Menindee storage critical — 41% and falling.", date: "2025-08-20" },
      { kind: "pollution", summary: "Blue-green algae bloom detected in Lake Hume.", date: "2025-08-05" },
    ],
    assets: [
      {
        id: "menindee",
        name: "Menindee Lakes — Storage",
        type: "dam",
        basinId: "murray-darling",
        operator: "WaterNSW",
        bbox: [142.30, -32.50, 142.55, -32.30],
        center: [142.42, -32.4],
        exposureUsdM: 95,
        frameworks: ["TNFD", "SBTN"],
        status: "red",
        score: 42,
      },
    ],
  },
  {
    id: "colorado",
    name: "Colorado River Basin",
    region: "Western United States",
    countries: ["US", "MX"],
    bbox: [-114.5, 35.5, -112.0, 37.5],
    center: [-114.3, 36.1],
    areaKm2: 637_000,
    populationM: 40.0,
    score: 44,
    status: "red",
    trend: -5,
    assetCount: 1,
    subIndices: [
      { key: "quantity", label: "Water quantity", score: 32, trend: -7, description: "Lake Mead at historic lows; Tier-2 shortage declared." },
      { key: "quality", label: "Water quality", score: 61, trend: -2, description: "Salinity rising; sediment plumes after monsoon events." },
      { key: "habitat", label: "Riparian habitat", score: 48, trend: -4, description: "Cottonwood-willow gallery loss in lower basin." },
      { key: "withdrawal", label: "Withdrawal pressure", score: 28, trend: -8, description: "Agricultural + municipal demand exceeds renewable supply." },
      { key: "regulatory", label: "Regulatory alignment", score: 70, trend: 3, description: "Post-2026 operating guidelines under negotiation." },
    ],
    signals: [
      { kind: "drought", summary: "Lake Mead elevation at 1,063 ft — Tier-2 shortage active.", date: "2025-08-25" },
    ],
    assets: [
      {
        id: "lake-mead",
        name: "Lake Mead — Hoover Dam",
        type: "dam",
        basinId: "colorado",
        operator: "U.S. Bureau of Reclamation",
        bbox: [-114.85, 36.00, -114.30, 36.45],
        center: [-114.55, 36.2],
        exposureUsdM: 220,
        frameworks: ["TNFD", "SBTN", "CDP"],
        status: "red",
        score: 39,
      },
    ],
  },
  {
    id: "indus",
    name: "Indus Basin",
    region: "South Asia",
    countries: ["PK", "IN", "CN", "AF"],
    bbox: [72.5, 33.7, 73.3, 34.2],
    center: [72.9, 34.0],
    areaKm2: 1_120_000,
    populationM: 268.0,
    score: 58,
    status: "amber",
    trend: -2,
    assetCount: 1,
    subIndices: [
      { key: "quantity", label: "Water quantity", score: 55, trend: -3, description: "Tarbela live storage variable; glacial-melt regime shifting." },
      { key: "quality", label: "Water quality", score: 49, trend: -4, description: "Heavy sediment loads post-monsoon; localised industrial discharge." },
      { key: "habitat", label: "Riparian habitat", score: 52, trend: -1, description: "Wetland loss in the lower delta continues." },
      { key: "withdrawal", label: "Withdrawal pressure", score: 47, trend: -3, description: "Groundwater depletion in Punjab agricultural belts." },
      { key: "regulatory", label: "Regulatory alignment", score: 71, trend: 2, description: "Bilateral treaty reporting active." },
    ],
    signals: [
      { kind: "flood", summary: "Monsoon-driven inundation along the Jhelum confluence.", date: "2025-08-18" },
    ],
    assets: [
      {
        id: "tarbela",
        name: "Tarbela Dam Reservoir",
        type: "dam",
        basinId: "indus",
        operator: "WAPDA",
        bbox: [72.60, 33.95, 72.90, 34.10],
        center: [72.69, 34.0],
        exposureUsdM: 140,
        frameworks: ["TNFD", "CDP"],
        status: "amber",
        score: 58,
      },
    ],
  },
  {
    id: "mekong",
    name: "Mekong Basin",
    region: "South-East Asia",
    countries: ["CN", "MM", "LA", "TH", "KH", "VN"],
    bbox: [103.5, 12.0, 104.5, 13.5],
    center: [104.0, 12.7],
    areaKm2: 795_000,
    populationM: 70.0,
    score: 63,
    status: "amber",
    trend: 1,
    assetCount: 1,
    subIndices: [
      { key: "quantity", label: "Water quantity", score: 60, trend: 2, description: "Tonle Sap reverse-flow event detected." },
      { key: "quality", label: "Water quality", score: 65, trend: 0, description: "Sediment delivery downstream reduced by upstream impoundment." },
      { key: "habitat", label: "Riparian habitat", score: 58, trend: -1, description: "Flooded-forest extent contracting." },
      { key: "withdrawal", label: "Withdrawal pressure", score: 62, trend: -1, description: "Hydropower expansion altering flow regime." },
      { key: "regulatory", label: "Regulatory alignment", score: 70, trend: 3, description: "MRC reporting active across riparian states." },
    ],
    signals: [
      { kind: "regulatory", summary: "Mekong River Commission joint monitoring update published.", date: "2025-08-10" },
    ],
    assets: [
      {
        id: "tonle-sap",
        name: "Tonle Sap Lake",
        type: "agriculture",
        basinId: "mekong",
        operator: "Cambodian Inland Fisheries",
        bbox: [103.60, 12.50, 104.40, 13.30],
        center: [104.0, 12.9],
        exposureUsdM: 75,
        frameworks: ["TNFD"],
        status: "amber",
        score: 63,
      },
    ],
  },
  {
    id: "amazon",
    name: "Amazon Basin",
    region: "South America",
    countries: ["BR", "PE", "CO", "VE", "EC", "BO"],
    bbox: [-49.0, -2.0, -48.0, -1.0],
    center: [-48.5, -1.5],
    areaKm2: 7_000_000,
    populationM: 30.0,
    score: 76,
    status: "green",
    trend: 0,
    assetCount: 1,
    subIndices: [
      { key: "quantity", label: "Water quantity", score: 80, trend: 1, description: "Discharge near long-term mean at Óbidos." },
      { key: "quality", label: "Water quality", score: 71, trend: -1, description: "Mercury hotspots near artisanal mining areas." },
      { key: "habitat", label: "Riparian habitat", score: 73, trend: -1, description: "Várzea forest loss continues at the eastern arc." },
      { key: "withdrawal", label: "Withdrawal pressure", score: 84, trend: 0, description: "Withdrawal a small fraction of renewable supply." },
      { key: "regulatory", label: "Regulatory alignment", score: 72, trend: 2, description: "TNFD pilots active; CSRD relevant for European-listed operators." },
    ],
    signals: [
      { kind: "pollution", summary: "Sediment plume detected near Belém port approach.", date: "2025-08-15" },
    ],
    assets: [
      {
        id: "belem-port",
        name: "Port of Belém",
        type: "port",
        basinId: "amazon",
        operator: "Companhia Docas do Pará",
        bbox: [-48.55, -1.48, -48.45, -1.40],
        center: [-48.5, -1.45],
        exposureUsdM: 60,
        frameworks: ["TNFD", "CSRD"],
        status: "green",
        score: 76,
      },
    ],
  },
  {
    id: "donana",
    name: "Doñana / Huelva Basin",
    region: "Southern Europe",
    countries: ["ES"],
    bbox: [-7.2, 36.7, -6.0, 37.7],
    center: [-6.5, 37.1],
    areaKm2: 54_252,
    populationM: 0.5,
    score: 38,
    status: "red",
    trend: -7,
    assetCount: 2,
    subIndices: [
      { key: "quantity", label: "Water quantity", score: 29, trend: -10, description: "NDWI declining sharply; aquifer overabstraction for berry irrigation driving surface-water loss. Marismas wetlands at historic low extent." },
      { key: "quality", label: "Water quality", score: 44, trend: -5, description: "Elevated turbidity and algal-bloom signals in the Guadalquivir estuary. Nitrate and pesticide runoff detected via spectral anomalies." },
      { key: "habitat", label: "Riparian habitat", score: 42, trend: -8, description: "Riparian NDVI in severe decline; marsh shrinkage confirmed by multi-year Sentinel-2 analysis. Critical for migratory waterbirds." },
      { key: "withdrawal", label: "Withdrawal pressure", score: 22, trend: -12, description: "Illegal and semi-legal irrigation wells exceeding sanctioned volumes. Strawberry and blueberry expansion accelerating demand." },
      { key: "regulatory", label: "Regulatory alignment", score: 51, trend: -3, description: "UNESCO World Heritage site under threat; EU infringement proceedings active. CSRD exposure high for berry-sourcing retailers." },
    ],
    signals: [
      { kind: "drought", summary: "Surface water extent at 30-year low — Marismas marshes 62% below baseline.", date: "2025-07-22" },
      { kind: "pollution", summary: "Algal bloom detected in Guadalquivir estuary; elevated chlorophyll-a proxy.", date: "2025-08-05" },
      { kind: "regulatory", summary: "EU formal notice issued over aquifer overabstraction in Doñana protected zone.", date: "2025-06-18" },
    ],
    assets: [
      {
        id: "huelva-berry-farms",
        name: "Huelva Berry Sourcing Region",
        type: "agriculture",
        basinId: "donana",
        operator: "Multiple EU Retail Suppliers",
        bbox: [-6.95, 37.10, -6.60, 37.45],
        center: [-6.78, 37.28],
        exposureUsdM: 340,
        frameworks: ["CSRD", "CSDDD", "SBTN", "TNFD"],
        status: "red",
        score: 31,
        galileo: { enhanced: true, positionAccuracyM: 0.4, certifiedAt: "2025-07-01T00:00:00Z" },
      },
      {
        id: "donana-wetland-station",
        name: "Doñana National Park — Wetland Monitor",
        type: "agriculture",
        basinId: "donana",
        operator: "Estación Biológica de Doñana (CSIC)",
        bbox: [-6.53, 36.88, -6.40, 37.02],
        center: [-6.46, 36.95],
        exposureUsdM: 15,
        frameworks: ["TNFD", "SBTN"],
        status: "red",
        score: 42,
        galileo: { enhanced: true, positionAccuracyM: 0.2, certifiedAt: "2025-06-15T00:00:00Z" },
      },
    ],
  },
]

export function getBasin(id: string): Basin | undefined {
  return BASINS.find((b) => b.id === id)
}

export function getAsset(id: string): Asset | undefined {
  for (const b of BASINS) {
    const a = b.assets.find((x) => x.id === id)
    if (a) return a
  }
  return undefined
}

export function statusColor(status: RagStatus): { bg: string; fg: string; label: string } {
  switch (status) {
    case "green":
      return { bg: "bg-[var(--rag-green)]/10", fg: "text-[var(--rag-green)]", label: "On track" }
    case "amber":
      return { bg: "bg-[var(--rag-amber)]/10", fg: "text-[var(--rag-amber)]", label: "At risk" }
    case "red":
      return { bg: "bg-[var(--rag-red)]/10", fg: "text-[var(--rag-red)]", label: "Critical" }
  }
}

export function scoreToStatus(score: number): RagStatus {
  if (score >= 70) return "green"
  if (score >= 55) return "amber"
  return "red"
}
