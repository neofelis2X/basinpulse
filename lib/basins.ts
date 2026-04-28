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

export type ProjectStatus = "active" | "completed" | "planned"
export type ProjectCategory =
  | "wetland-restoration"
  | "riparian-buffer"
  | "irrigation-efficiency"
  | "floodplain-reconnection"
  | "reforestation"
  | "pollution-control"

export type HealthDelta = {
  quantity: number
  quality: number
  habitat: number
  /** Pre-computed composite: quantity×0.45 + quality×0.20 + habitat×0.35 */
  overall: number
}

export type StewardshipProject = {
  id: string
  name: string
  basinId: string
  subBasinName: string
  subBasinHybCode: string
  category: ProjectCategory
  description: string
  operator: string
  partner: string
  startDate: string
  endDate?: string
  status: ProjectStatus
  budget: string
  areaHa: number
  deliveredMetric: string
  baselineScores: { quantity: number; quality: number; habitat: number }
  healthDelta: HealthDelta
  center: [number, number]
}

function delta(q: number, qlt: number, h: number): HealthDelta {
  return { quantity: q, quality: qlt, habitat: h, overall: Math.round(q * 0.45 + qlt * 0.20 + h * 0.35) }
}

export const STEWARDSHIP_PROJECTS: StewardshipProject[] = [
  // ── Rhine ────────────────────────────────────────────────────────────────
  {
    id: "rhine-floodplain-cologne",
    name: "Cologne Floodplain Reconnection",
    basinId: "rhine",
    subBasinName: "Niederrhein",
    subBasinHybCode: "2020045080",
    category: "floodplain-reconnection",
    description: "Breaching of historical embankments to reconnect 480 ha of Rhine floodplain near Cologne, restoring natural flood retention and riparian habitat.",
    operator: "Wasser- und Schifffahrtsamt Rhein",
    partner: "WWF Deutschland / NRW Umweltministerium",
    startDate: "2023-04-01",
    status: "active",
    budget: "€ 3.2M",
    areaHa: 480,
    deliveredMetric: "480 ha floodplain reconnected; est. 2.1 hm³ retention capacity restored",
    baselineScores: { quantity: 64, quality: 78, habitat: 74 },
    healthDelta: delta(6, 3, 14),
    center: [6.95, 50.95],
  },
  {
    id: "rhine-riparian-mainz",
    name: "Mainz–Wiesbaden Riparian Buffer Strips",
    basinId: "rhine",
    subBasinName: "Mittelrhein",
    subBasinHybCode: "2020044920",
    category: "riparian-buffer",
    description: "Establishment of 12 km of native riparian buffer strips along the Middle Rhine, filtering agricultural runoff and improving bank habitat.",
    operator: "Struktur- und Genehmigungsdirektion Süd",
    partner: "NABU Rheinland-Pfalz",
    startDate: "2022-09-01",
    endDate: "2024-06-30",
    status: "completed",
    budget: "€ 1.1M",
    areaHa: 95,
    deliveredMetric: "12 km buffer strips established; nitrate load reduction ~18%",
    baselineScores: { quantity: 64, quality: 78, habitat: 74 },
    healthDelta: delta(2, 5, 10),
    center: [8.15, 50.0],
  },
  {
    id: "rhine-gravel-bar-upper",
    name: "Upper Rhine Gravel Bar Rehabilitation",
    basinId: "rhine",
    subBasinName: "Oberrhein",
    subBasinHybCode: "2020044760",
    category: "wetland-restoration",
    description: "Removal of channelisation structures to restore braided river morphology and gravel bar habitats for spawning fish in the Upper Rhine.",
    operator: "Regierungspräsidium Freiburg",
    partner: "IKSR / Lachsprojekt Rhein",
    startDate: "2025-03-01",
    status: "planned",
    budget: "€ 2.8M",
    areaHa: 210,
    deliveredMetric: "Target: 6 km channel remeandering; 210 ha gravel bar habitat",
    baselineScores: { quantity: 64, quality: 78, habitat: 74 },
    healthDelta: delta(0, 0, 8),
    center: [7.7, 47.9],
  },

  // ── Po ───────────────────────────────────────────────────────────────────
  {
    id: "po-delta-wetland",
    name: "Po Delta Wetland Re-flooding",
    basinId: "po",
    subBasinName: "Po Delta",
    subBasinHybCode: "2050016550",
    category: "wetland-restoration",
    description: "Re-flooding of 1,200 ha of drained lagoon and valley bottom in the Comacchio area, restoring bird habitat and natural water filtration.",
    operator: "Parco del Delta del Po",
    partner: "Regione Emilia-Romagna / EU LIFE programme",
    startDate: "2023-10-01",
    status: "active",
    budget: "€ 4.7M",
    areaHa: 1200,
    deliveredMetric: "640 ha re-flooded to date; est. 3.8 hm³ water retention added",
    baselineScores: { quantity: 51, quality: 60, habitat: 64 },
    healthDelta: delta(5, 6, 16),
    center: [12.25, 44.75],
  },
  {
    id: "po-drip-lombardy",
    name: "Lombardy Drip Irrigation Pilot",
    basinId: "po",
    subBasinName: "Po di Lambro",
    subBasinHybCode: "2050016180",
    category: "irrigation-efficiency",
    description: "Conversion of 3,400 ha of flood-irrigated cereal fields to precision drip irrigation in the Po-Lambro sub-basin, reducing abstraction by 35%.",
    operator: "Consorzio di Bonifica Est Ticino Villoresi",
    partner: "Regione Lombardia / Netafim Italia",
    startDate: "2024-04-01",
    status: "active",
    budget: "€ 5.2M",
    areaHa: 3400,
    deliveredMetric: "1,800 ha converted; 12.4 hm³ /yr abstraction avoided to date",
    baselineScores: { quantity: 51, quality: 60, habitat: 64 },
    healthDelta: delta(9, 0, 0),
    center: [9.55, 45.35],
  },
  {
    id: "po-riparian-ticino",
    name: "Ticino Corridor Reforestation",
    basinId: "po",
    subBasinName: "Ticino",
    subBasinHybCode: "2050015920",
    category: "reforestation",
    description: "Planting of 85,000 native riparian trees (alder, willow, poplar) along 45 km of the Ticino corridor to restore shading, bank stability, and insect habitat.",
    operator: "Parco Lombardo della Valle del Ticino",
    partner: "Politecnico di Milano / EU LIFE Ticino",
    startDate: "2025-11-01",
    status: "planned",
    budget: "€ 1.9M",
    areaHa: 320,
    deliveredMetric: "Target: 85,000 trees; 320 ha riparian woodland established",
    baselineScores: { quantity: 51, quality: 60, habitat: 64 },
    healthDelta: delta(0, 4, 11),
    center: [8.85, 45.5],
  },

  // ── Danube ───────────────────────────────────────────────────────────────
  {
    id: "danube-drava-floodplain",
    name: "Danube-Drava Floodplain Reconnection",
    basinId: "danube",
    subBasinName: "Drau / Drava",
    subBasinHybCode: "2060033570",
    category: "floodplain-reconnection",
    description: "Reconnection of 3,500 ha of the Danube-Drava floodplain in Croatia, one of the largest European floodplain restoration projects, restoring natural flood dynamics and oak-dominated gallery forest.",
    operator: "JU Priroda / Croatian Ministry of Environment",
    partner: "WWF Adria / EU LIFE programme",
    startDate: "2022-05-01",
    status: "active",
    budget: "€ 8.1M",
    areaHa: 3500,
    deliveredMetric: "1,900 ha floodplain reconnected; 6.2 hm³ flood retention restored",
    baselineScores: { quantity: 60, quality: 55, habitat: 68 },
    healthDelta: delta(7, 0, 13),
    center: [18.85, 45.55],
  },
  {
    id: "danube-iron-gates-bypass",
    name: "Iron Gates Fish Bypass Channel",
    basinId: "danube",
    subBasinName: "Đerdap / Iron Gates",
    subBasinHybCode: "2060037820",
    category: "pollution-control",
    description: "Construction of a 1.8 km fish bypass channel around the Iron Gates I dam, restoring migration corridors for Danube sturgeon and other diadromous species.",
    operator: "Elektroprivreda Srbije / Hidroelectrica Romania",
    partner: "WWF / Danube Sturgeon Task Force",
    startDate: "2021-09-01",
    endDate: "2024-12-01",
    status: "completed",
    budget: "€ 12.4M",
    areaHa: 180,
    deliveredMetric: "1.8 km bypass operational; first confirmed sturgeon passage 2024",
    baselineScores: { quantity: 60, quality: 55, habitat: 68 },
    healthDelta: delta(0, 0, 6),
    center: [22.45, 44.68],
  },
  {
    id: "danube-nitrate-buffer",
    name: "Austrian Nitrate Buffer Strips",
    basinId: "danube",
    subBasinName: "Donau – Wien",
    subBasinHybCode: "2060030640",
    category: "pollution-control",
    description: "Installation of 55 km of native grass and wildflower buffer strips along Austrian Danube tributaries to intercept agricultural nitrate and phosphorus before entering the main channel.",
    operator: "Niederösterreichische Landesregierung",
    partner: "ÖPUL agri-environment scheme / WWF Österreich",
    startDate: "2023-03-01",
    status: "active",
    budget: "€ 2.3M",
    areaHa: 420,
    deliveredMetric: "38 km buffer established; nitrate interception ~22% on monitored reaches",
    baselineScores: { quantity: 60, quality: 55, habitat: 68 },
    healthDelta: delta(0, 9, 3),
    center: [16.45, 48.2],
  },

  // ── Ebro ─────────────────────────────────────────────────────────────────
  {
    id: "ebro-delta-restoration",
    name: "Ebro Delta Wetland Recovery",
    basinId: "ebro",
    subBasinName: "Baix Ebre",
    subBasinHybCode: "2080013790",
    category: "wetland-restoration",
    description: "Restoration of the L'Encanyissada lagoon complex in the Ebro Delta, reversing decades of drainage and saline intrusion to recover 2,200 ha of internationally protected wetland.",
    operator: "Parc Natural del Delta de l'Ebre",
    partner: "Generalitat de Catalunya / SEO / BirdLife",
    startDate: "2023-06-01",
    status: "active",
    budget: "€ 6.4M",
    areaHa: 2200,
    deliveredMetric: "1,100 ha lagoon habitat restored; flamingo colony returned 2024",
    baselineScores: { quantity: 44, quality: 58, habitat: 55 },
    healthDelta: delta(4, 6, 15),
    center: [0.68, 40.63],
  },
  {
    id: "ebro-drip-aragon",
    name: "Aragón Drip Irrigation Conversion",
    basinId: "ebro",
    subBasinName: "Ebro – Aragón",
    subBasinHybCode: "2080012480",
    category: "irrigation-efficiency",
    description: "Large-scale conversion of 8,500 ha of gravity-irrigated fruit and vegetable fields in Aragón to precision drip and micro-sprinkler irrigation, targeting 40% reduction in water abstractions.",
    operator: "Comunidades de Regantes del Ebro",
    partner: "CHE (Confederación Hidrográfica del Ebro) / EU FEADER",
    startDate: "2023-01-01",
    status: "active",
    budget: "€ 14.8M",
    areaHa: 8500,
    deliveredMetric: "4,200 ha converted; 28.6 hm³ /yr abstraction avoided to date",
    baselineScores: { quantity: 44, quality: 58, habitat: 55 },
    healthDelta: delta(11, 0, 0),
    center: [-0.35, 41.55],
  },
  {
    id: "ebro-cottonwood-riparian",
    name: "Native Cottonwood Riparian Recovery",
    basinId: "ebro",
    subBasinName: "Ebro Medio",
    subBasinHybCode: "2080012950",
    category: "reforestation",
    description: "Removal of invasive Robinia pseudoacacia and replanting with native black poplar and white willow along 30 km of the middle Ebro, restoring shade, bank stability, and aquatic invertebrate habitat.",
    operator: "Gobierno de Aragón — Departamento de Agricultura",
    partner: "SEO / BirdLife Aragón / Fundación Iberdrola",
    startDate: "2025-10-01",
    status: "planned",
    budget: "€ 2.1M",
    areaHa: 280,
    deliveredMetric: "Target: 30 km restoration corridor; 280 ha riparian woodland",
    baselineScores: { quantity: 44, quality: 58, habitat: 55 },
    healthDelta: delta(0, 3, 9),
    center: [-0.88, 41.75],
  },

  // ── Doñana ───────────────────────────────────────────────────────────────
  {
    id: "donana-marismas-restoration",
    name: "Marismas Riparian Buffer Restoration",
    basinId: "donana",
    subBasinName: "Guadalquivir Bajo",
    subBasinHybCode: "2080028430",
    category: "riparian-buffer",
    description: "Re-establishment of native riparian buffer zones along the Guadalquivir estuary margins and seasonal streams feeding the Doñana Marismas, reducing agricultural runoff and improving wetland water quality.",
    operator: "Confederación Hidrográfica del Guadalquivir",
    partner: "Doñana Biological Station (CSIC) / WWF España",
    startDate: "2024-02-01",
    status: "active",
    budget: "€ 3.4M",
    areaHa: 580,
    deliveredMetric: "0.18 / 0.58 hm³ /yr abstraction reduced; 210 ha buffer established",
    baselineScores: { quantity: 29, quality: 44, habitat: 42 },
    healthDelta: delta(8, 4, 12),
    center: [-6.35, 37.0],
  },
  {
    id: "donana-drip-berry",
    name: "Drip Irrigation Pilot — Berry Cohort A",
    basinId: "donana",
    subBasinName: "Condado de Huelva",
    subBasinHybCode: "2080029100",
    category: "irrigation-efficiency",
    description: "Conversion of 740 ha of flood and overhead berry irrigation to sub-surface drip in Huelva province, targeting 35% groundwater abstraction reduction in the critical Doñana aquifer recharge zone.",
    operator: "Freshuelva / Cooperativa Agrícola Provincial",
    partner: "Junta de Andalucía / Ministerio para la Transición Ecológica",
    startDate: "2024-08-01",
    status: "active",
    budget: "€ 5.6M",
    areaHa: 740,
    deliveredMetric: "0.08 / 0.44 hm³ /yr abstraction avoided; 320 ha converted",
    baselineScores: { quantity: 29, quality: 44, habitat: 42 },
    healthDelta: delta(7, 0, 0),
    center: [-6.85, 37.32],
  },
  {
    id: "donana-aquifer-recharge",
    name: "Sand Dune Aquifer Recharge Basins",
    basinId: "donana",
    subBasinName: "Marismas del Guadalquivir",
    subBasinHybCode: "2080029210",
    category: "wetland-restoration",
    description: "Construction of 14 infiltration basins in the Doñana dune system to capture winter rainfall and channel it into the critically over-exploited Almonte-Marismas aquifer, supplementing base flows to the Marismas.",
    operator: "Parque Nacional de Doñana / Ministerio para la Transición Ecológica",
    partner: "Instituto Geológico y Minero de España (IGME)",
    startDate: "2025-05-01",
    status: "planned",
    budget: "€ 7.2M",
    areaHa: 145,
    deliveredMetric: "Target: 14 infiltration basins; est. 4.1 hm³ /yr aquifer recharge",
    baselineScores: { quantity: 29, quality: 44, habitat: 42 },
    healthDelta: delta(10, 3, 0),
    center: [-6.5, 36.95],
  },
]

export function getProject(id: string): StewardshipProject | undefined {
  return STEWARDSHIP_PROJECTS.find((p) => p.id === id)
}

export function getProjectsForBasin(basinId: string): StewardshipProject[] {
  return STEWARDSHIP_PROJECTS.filter((p) => p.basinId === basinId)
}

// ─── IoT Sensor types ────────────────────────────────────────────────────────

export type SensorKind = "flow-gauge" | "turbidity-probe" | "do-sensor" | "soil-moisture" | "water-temperature" | "groundwater-depth"

export type IoTReading = {
  parameter: string
  value: number
  unit: string
  satelliteProxy: {
    value: number
    source: string
    agreementPct: number
  }
  timestamp: string
}

export type IoTSensor = {
  id: string
  basinId: string
  name: string
  kind: SensorKind
  center: [number, number]
  galileo: { enhanced: boolean; positionAccuracyM: number; certifiedAt: string }
  readings: IoTReading[]
  lastUpdated: string
}

export const IOT_SENSORS: IoTSensor[] = [
  // ── Rhine ────────────────────────────────────────────────────────────────
  {
    id: "rhine-lobith-flow",
    basinId: "rhine",
    name: "Lobith Discharge Gauge",
    kind: "flow-gauge",
    center: [6.11, 51.85],
    galileo: { enhanced: true, positionAccuracyM: 0.3, certifiedAt: "2024-11-01T00:00:00Z" },
    lastUpdated: "2025-04-28T06:00:00Z",
    readings: [
      {
        parameter: "Discharge",
        value: 1840,
        unit: "m³/s",
        satelliteProxy: { value: 1910, source: "Sentinel-1 SAR coherence", agreementPct: 96 },
        timestamp: "2025-04-28T06:00:00Z",
      },
    ],
  },
  {
    id: "rhine-rotterdam-turbidity",
    basinId: "rhine",
    name: "Rotterdam Estuary Turbidity Probe",
    kind: "turbidity-probe",
    center: [4.48, 51.89],
    galileo: { enhanced: true, positionAccuracyM: 0.4, certifiedAt: "2024-11-01T00:00:00Z" },
    lastUpdated: "2025-04-28T06:00:00Z",
    readings: [
      {
        parameter: "Turbidity",
        value: 18.4,
        unit: "NTU",
        satelliteProxy: { value: 19.8, source: "Sentinel-2 B04 reflectance", agreementPct: 93 },
        timestamp: "2025-04-28T06:00:00Z",
      },
    ],
  },
  // ── Po ───────────────────────────────────────────────────────────────────
  {
    id: "po-pavia-soil-moisture",
    basinId: "po",
    name: "Pavia Soil Moisture Probe",
    kind: "soil-moisture",
    center: [9.16, 45.19],
    galileo: { enhanced: true, positionAccuracyM: 0.5, certifiedAt: "2024-10-15T00:00:00Z" },
    lastUpdated: "2025-04-28T05:30:00Z",
    readings: [
      {
        parameter: "Volumetric Soil Moisture",
        value: 0.24,
        unit: "m³/m³",
        satelliteProxy: { value: 0.22, source: "Sentinel-1 VV/VH backscatter", agreementPct: 91 },
        timestamp: "2025-04-28T05:30:00Z",
      },
    ],
  },
  {
    id: "po-delta-do",
    basinId: "po",
    name: "Po Delta DO Sensor",
    kind: "do-sensor",
    center: [12.54, 44.89],
    galileo: { enhanced: true, positionAccuracyM: 0.6, certifiedAt: "2024-10-15T00:00:00Z" },
    lastUpdated: "2025-04-28T05:30:00Z",
    readings: [
      {
        parameter: "Chlorophyll-a",
        value: 12.6,
        unit: "µg/L",
        satelliteProxy: { value: 11.8, source: "Sentinel-3 OLCI Chl-a retrieval", agreementPct: 94 },
        timestamp: "2025-04-28T05:30:00Z",
      },
    ],
  },
  // ── Danube ───────────────────────────────────────────────────────────────
  {
    id: "danube-bratislava-flow",
    basinId: "danube",
    name: "Bratislava Flow Gauge",
    kind: "flow-gauge",
    center: [17.11, 48.14],
    galileo: { enhanced: true, positionAccuracyM: 0.3, certifiedAt: "2024-09-20T00:00:00Z" },
    lastUpdated: "2025-04-28T06:00:00Z",
    readings: [
      {
        parameter: "Discharge",
        value: 2210,
        unit: "m³/s",
        satelliteProxy: { value: 2350, source: "Sentinel-1 SAR coherence", agreementPct: 94 },
        timestamp: "2025-04-28T06:00:00Z",
      },
    ],
  },
  {
    id: "danube-iron-gates-turbidity",
    basinId: "danube",
    name: "Iron Gates Turbidity Probe",
    kind: "turbidity-probe",
    center: [22.55, 44.67],
    galileo: { enhanced: true, positionAccuracyM: 0.5, certifiedAt: "2024-09-20T00:00:00Z" },
    lastUpdated: "2025-04-28T06:00:00Z",
    readings: [
      {
        parameter: "Turbidity",
        value: 22.1,
        unit: "NTU",
        satelliteProxy: { value: 24.0, source: "Sentinel-2 B04 reflectance", agreementPct: 92 },
        timestamp: "2025-04-28T06:00:00Z",
      },
    ],
  },
  // ── Ebro ─────────────────────────────────────────────────────────────────
  {
    id: "ebro-tortosa-flow",
    basinId: "ebro",
    name: "Tortosa Discharge Gauge",
    kind: "flow-gauge",
    center: [0.52, 40.81],
    galileo: { enhanced: true, positionAccuracyM: 0.4, certifiedAt: "2024-08-01T00:00:00Z" },
    lastUpdated: "2025-04-28T05:00:00Z",
    readings: [
      {
        parameter: "Discharge",
        value: 118,
        unit: "m³/s",
        satelliteProxy: { value: 125, source: "Sentinel-1 SAR coherence", agreementPct: 94 },
        timestamp: "2025-04-28T05:00:00Z",
      },
    ],
  },
  {
    id: "ebro-aragon-soil-moisture",
    basinId: "ebro",
    name: "Aragón Irrigation Soil Moisture",
    kind: "soil-moisture",
    center: [-0.35, 41.62],
    galileo: { enhanced: true, positionAccuracyM: 0.5, certifiedAt: "2024-08-01T00:00:00Z" },
    lastUpdated: "2025-04-28T05:00:00Z",
    readings: [
      {
        parameter: "Volumetric Soil Moisture",
        value: 0.17,
        unit: "m³/m³",
        satelliteProxy: { value: 0.18, source: "Sentinel-1 VV/VH backscatter", agreementPct: 94 },
        timestamp: "2025-04-28T05:00:00Z",
      },
    ],
  },
  // ── Doñana ───────────────────────────────────────────────────────────────
  {
    id: "donana-almonte-groundwater",
    basinId: "donana",
    name: "Almonte–Marismas Groundwater Sensor",
    kind: "groundwater-depth",
    center: [-6.52, 37.15],
    galileo: { enhanced: true, positionAccuracyM: 0.4, certifiedAt: "2024-07-10T00:00:00Z" },
    lastUpdated: "2025-04-28T04:00:00Z",
    readings: [
      {
        parameter: "Groundwater Depth",
        value: 4.8,
        unit: "m bgl",
        satelliteProxy: { value: 5.1, source: "Sentinel-1 InSAR subsidence", agreementPct: 91 },
        timestamp: "2025-04-28T04:00:00Z",
      },
    ],
  },
  {
    id: "donana-guadalquivir-turbidity",
    basinId: "donana",
    name: "Guadalquivir Estuary Turbidity Probe",
    kind: "turbidity-probe",
    center: [-6.38, 36.92],
    galileo: { enhanced: true, positionAccuracyM: 0.5, certifiedAt: "2024-07-10T00:00:00Z" },
    lastUpdated: "2025-04-28T04:00:00Z",
    readings: [
      {
        parameter: "Turbidity",
        value: 31.4,
        unit: "NTU",
        satelliteProxy: { value: 33.2, source: "Sentinel-3 OLCI turbidity", agreementPct: 95 },
        timestamp: "2025-04-28T04:00:00Z",
      },
    ],
  },
]

export function getSensorsForBasin(basinId: string): IoTSensor[] {
  return IOT_SENSORS.filter((s) => s.basinId === basinId)
}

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
