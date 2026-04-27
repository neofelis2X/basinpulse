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
      { key: "withdrawal", label: "Withdrawal pressure", score: 89, trend: -4, description: "WRI Aqueduct 4.0: Low-Medium baseline water stress (0.55). Cooling-water demand rising with thermal generation fleet." },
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
    id: "po",
    name: "Po Basin",
    region: "Northern Italy",
    countries: ["IT"],
    bbox: [6.5, 44.0, 13.5, 46.0],
    center: [10.5, 45.0],
    areaKm2: 74_500,
    populationM: 16.0,
    score: 58,
    status: "amber",
    trend: -5,
    assetCount: 2,
    subIndices: [
      { key: "quantity", label: "Water quantity", score: 51, trend: -8, description: "2022 recorded worst Po drought in 70 years; low river discharge persisting; snowpack below historical average." },
      { key: "quality", label: "Water quality", score: 60, trend: -3, description: "Elevated nitrates from intensive agriculture; algal blooms in Po Delta; reduced dilution capacity at low flow." },
      { key: "habitat", label: "Riparian habitat", score: 64, trend: -4, description: "Riparian woodland declining in the middle Po; wetland fragmentation in the delta; NDVI stress in summer drought windows." },
      { key: "withdrawal", label: "Withdrawal pressure", score: 44, trend: -6, description: "WRI Aqueduct 4.0: High baseline water stress (2.8). Agriculture accounts for ~80% of Po water use; rice irrigation (Lombardy/Piedmont) and maize under pressure in drought years." },
      { key: "regulatory", label: "Regulatory alignment", score: 67, trend: 2, description: "EU Water Framework Directive compliance reporting active; CSRD high exposure for Italian food manufacturers sourcing from Po Valley." },
    ],
    signals: [
      { kind: "drought", summary: "Po discharge at Pontelagoscuro 40% below seasonal median — third consecutive low-flow summer.", date: "2025-07-18" },
      { kind: "pollution", summary: "Nitrate exceedance detected in lower Po tributaries (Lambro, Mincio).", date: "2025-06-30" },
    ],
    assets: [
      {
        id: "po-valley-wheat",
        name: "Po Valley Wheat & Maize Sourcing Region",
        type: "agriculture",
        basinId: "po",
        operator: "Multiple EU Food Manufacturers",
        bbox: [9.5, 44.8, 12.2, 45.5],
        center: [10.9, 45.1],
        exposureUsdM: 580,
        frameworks: ["CSRD", "CSDDD", "SBTN"],
        status: "amber",
        score: 54,
      },
      {
        id: "po-delta-wetland",
        name: "Po Delta — Wetland Monitor",
        type: "agriculture",
        basinId: "po",
        operator: "Parco del Delta del Po",
        bbox: [12.0, 44.6, 12.7, 45.0],
        center: [12.35, 44.8],
        exposureUsdM: 20,
        frameworks: ["TNFD", "SBTN"],
        status: "amber",
        score: 62,
        galileo: { enhanced: true, positionAccuracyM: 0.5, certifiedAt: "2025-03-01T00:00:00Z" },
      },
    ],
  },
  {
    id: "danube",
    name: "Danube / Pannonian Basin",
    region: "Central Europe",
    countries: ["HU", "SK", "AT", "RS", "RO", "HR"],
    bbox: [16.5, 45.5, 22.5, 48.5],
    center: [19.5, 47.0],
    areaKm2: 320_000,
    populationM: 28.0,
    score: 62,
    status: "amber",
    trend: -3,
    assetCount: 2,
    subIndices: [
      { key: "quantity", label: "Water quantity", score: 60, trend: -4, description: "Danube discharge variable; Tisza tributaries in prolonged low-flow; Pannonian groundwater declining under irrigation demand." },
      { key: "quality", label: "Water quality", score: 55, trend: -5, description: "Agricultural runoff driving Black Sea eutrophication; nitrate and phosphorus loads elevated; periodic algal bloom events." },
      { key: "habitat", label: "Riparian habitat", score: 68, trend: -2, description: "Floodplain restoration underway along Tisza; remnant gallery forest patches declining in the Hungarian plain." },
      { key: "withdrawal", label: "Withdrawal pressure", score: 92, trend: -4, description: "WRI Aqueduct 4.0: Low baseline water stress (0.42). Large catchment with high renewable supply. Irrigation expansion on the Pannonian plain is increasing extraction pressure." },
      { key: "regulatory", label: "Regulatory alignment", score: 72, trend: 1, description: "ICPDR (Danube River Protection Convention) compliance active; CSRD high exposure for grain traders and food processors." },
    ],
    signals: [
      { kind: "drought", summary: "Tisza low-flow advisory — 35% below seasonal median at Szolnok.", date: "2025-07-30" },
      { kind: "pollution", summary: "Elevated phosphorus loads detected entering the Danube from Dráva tributary.", date: "2025-06-15" },
    ],
    assets: [
      {
        id: "pannonian-grain",
        name: "Pannonian Grain Processing Cluster",
        type: "agriculture",
        basinId: "danube",
        operator: "Multiple EU Grain Traders",
        bbox: [18.0, 46.5, 21.0, 48.0],
        center: [19.5, 47.3],
        exposureUsdM: 390,
        frameworks: ["CSRD", "CSDDD", "TNFD"],
        status: "amber",
        score: 59,
      },
      {
        id: "tisza-wetland",
        name: "Tisza River Wetland Restoration Zone",
        type: "agriculture",
        basinId: "danube",
        operator: "WWF Hungary / National Park Directorate",
        bbox: [20.0, 47.2, 21.2, 48.0],
        center: [20.6, 47.6],
        exposureUsdM: 12,
        frameworks: ["TNFD", "SBTN"],
        status: "amber",
        score: 66,
        galileo: { enhanced: true, positionAccuracyM: 0.6, certifiedAt: "2025-04-01T00:00:00Z" },
      },
    ],
  },
  {
    id: "ebro",
    name: "Ebro Basin",
    region: "North-East Spain",
    countries: ["ES"],
    bbox: [-2.0, 40.5, 2.5, 43.0],
    center: [0.0, 41.5],
    areaKm2: 85_534,
    populationM: 3.5,
    score: 52,
    status: "amber",
    trend: -6,
    assetCount: 2,
    subIndices: [
      { key: "quantity", label: "Water quantity", score: 44, trend: -9, description: "Ebro reservoir storage at 45% capacity; snowpack deficit in the Pyrenees reducing spring recharge; NDWI declining across the middle basin." },
      { key: "quality", label: "Water quality", score: 58, trend: -3, description: "Salinity intrusion at the Ebro Delta; suspended sediment and turbidity elevated after reservoir management changes." },
      { key: "habitat", label: "Riparian habitat", score: 55, trend: -5, description: "Riparian vegetation stress in the semi-arid middle Ebro; Ebro Delta wetland shrinkage; loss of aquatic habitat connectivity." },
      { key: "withdrawal", label: "Withdrawal pressure", score: 30, trend: -7, description: "WRI Aqueduct 4.0: High-Extremely High baseline water stress (3.5). ~80% of Ebro water extracted for irrigation; fruit and vegetable demand accelerating with hotter, drier Mediterranean summers." },
      { key: "regulatory", label: "Regulatory alignment", score: 64, trend: 0, description: "CHE (Confederación Hidrográfica del Ebro) reporting active; CSRD and CSDDD exposure for European retailers sourcing Aragón produce." },
    ],
    signals: [
      { kind: "drought", summary: "Ebro reservoir system at 45% — 20-year low for this date; exceptional drought declared in Aragón.", date: "2025-08-02" },
      { kind: "regulatory", summary: "EU Water Framework Directive review flags Ebro as 'at risk' of failing good ecological status by 2027.", date: "2025-05-20" },
    ],
    assets: [
      {
        id: "aragon-irrigation",
        name: "Aragón Irrigation District — Fruit & Vegetables",
        type: "agriculture",
        basinId: "ebro",
        operator: "Comunidades de Regantes del Ebro",
        bbox: [-0.5, 41.2, 1.8, 42.2],
        center: [0.6, 41.7],
        exposureUsdM: 260,
        frameworks: ["CSRD", "CSDDD", "SBTN", "TNFD"],
        status: "red",
        score: 46,
        galileo: { enhanced: true, positionAccuracyM: 0.4, certifiedAt: "2025-05-01T00:00:00Z" },
      },
      {
        id: "ebro-delta-rice",
        name: "Ebro Delta Rice Cultivation",
        type: "agriculture",
        basinId: "ebro",
        operator: "Consorci del Parc Natural del Delta de l'Ebre",
        bbox: [0.50, 40.55, 0.92, 40.80],
        center: [0.72, 40.68],
        exposureUsdM: 45,
        frameworks: ["TNFD", "SBTN"],
        status: "amber",
        score: 55,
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
      { key: "withdrawal", label: "Withdrawal pressure", score: 16, trend: -12, description: "WRI Aqueduct 4.0: Extremely High baseline water stress (4.2). Illegal and semi-legal irrigation wells documented exceeding sanctioned volumes. Strawberry and blueberry expansion accelerating demand in a region with critically low recharge." },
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
