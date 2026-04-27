/**
 * Copernicus Data Space Ecosystem (CDSE) client.
 *
 * Wraps:
 *   - OAuth client_credentials (Keycloak)        identity.dataspace.copernicus.eu
 *   - Sentinel Hub Processing API                sh.dataspace.copernicus.eu/api/v1/process
 *   - Sentinel Hub Statistical API               sh.dataspace.copernicus.eu/api/v1/statistics
 *   - STAC Catalog                               catalogue.dataspace.copernicus.eu/stac
 *
 * Designed for serverless: in-memory token cache valid for the lambda lifetime.
 * If CDSE_CLIENT_ID / CDSE_CLIENT_SECRET are not set, helpers throw a structured
 * error so callers can fall back gracefully.
 */

const TOKEN_URL =
  "https://identity.dataspace.copernicus.eu/auth/realms/CDSE/protocol/openid-connect/token"
const PROCESS_URL = "https://sh.dataspace.copernicus.eu/api/v1/process"
const STATS_URL = "https://sh.dataspace.copernicus.eu/api/v1/statistics"
const STAC_URL = "https://catalogue.dataspace.copernicus.eu/stac"
const CDSE_TIMEOUT_MS = 12_000
const CDSE_RETRY_DELAYS_MS = [350, 900]

export class CdseConfigError extends Error {
  constructor(message = "CDSE credentials not configured") {
    super(message)
    this.name = "CdseConfigError"
  }
}

let cachedToken: { token: string; expiresAt: number } | null = null

function withTimeoutSignal(timeoutMs = CDSE_TIMEOUT_MS): AbortSignal {
  const controller = new AbortController()
  setTimeout(() => controller.abort(), timeoutMs)
  return controller.signal
}

function isTransientCdseError(error: unknown): boolean {
  if (!(error instanceof Error)) return false
  const msg = error.message.toLowerCase()
  return msg.includes("aborted") || msg.includes("timeout") || msg.includes("timed out")
}

function shouldRetryStatus(status: number): boolean {
  return status === 408 || status === 429 || status >= 500
}

async function sleep(ms: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms))
}

async function fetchWithRetry(
  input: RequestInfo | URL,
  init: RequestInit,
  options?: { retries?: number; timeoutMs?: number; label?: string },
): Promise<Response> {
  const retries = options?.retries ?? CDSE_RETRY_DELAYS_MS.length
  const timeoutMs = options?.timeoutMs ?? CDSE_TIMEOUT_MS
  let lastError: unknown

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(input, { ...init, signal: withTimeoutSignal(timeoutMs) })
      if (attempt < retries && shouldRetryStatus(res.status)) {
        await sleep(CDSE_RETRY_DELAYS_MS[Math.min(attempt, CDSE_RETRY_DELAYS_MS.length - 1)] ?? 1000)
        continue
      }
      return res
    } catch (error) {
      lastError = error
      if (attempt >= retries || !isTransientCdseError(error)) throw error
      await sleep(CDSE_RETRY_DELAYS_MS[Math.min(attempt, CDSE_RETRY_DELAYS_MS.length - 1)] ?? 1000)
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error(`${options?.label ?? "CDSE request"} failed after retries`)
}

export function isCdseConfigured(): boolean {
  return Boolean(process.env.CDSE_CLIENT_ID && process.env.CDSE_CLIENT_SECRET)
}

/**
 * Returns true only when both credentials are set AND ENABLE_LIVE_DATA=true.
 * Use this in API routes to gate live CDSE calls. The generate script uses
 * isCdseConfigured() directly since it must work without the env flag.
 */
export function isLiveDataEnabled(): boolean {
  return process.env.ENABLE_LIVE_DATA === "true" && isCdseConfigured()
}

async function getAccessToken(): Promise<string> {
  if (!isCdseConfigured()) throw new CdseConfigError()

  const now = Date.now()
  if (cachedToken && cachedToken.expiresAt - 60_000 > now) {
    return cachedToken.token
  }

  const body = new URLSearchParams({
    grant_type: "client_credentials",
    client_id: process.env.CDSE_CLIENT_ID!,
    client_secret: process.env.CDSE_CLIENT_SECRET!,
  })

  const res = await fetchWithRetry(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
    cache: "no-store",
  }, { retries: 1, label: "CDSE token request" })

  if (!res.ok) {
    const text = await res.text()
    throw new Error(`CDSE token request failed: ${res.status} ${text}`)
  }

  const json = (await res.json()) as { access_token: string; expires_in: number }
  cachedToken = {
    token: json.access_token,
    expiresAt: now + json.expires_in * 1000,
  }
  return json.access_token
}

export type BBox = [number, number, number, number] // [minX, minY, maxX, maxY] in EPSG:4326

export type ProcessImageOpts = {
  bbox: BBox
  width?: number
  height?: number
  /** ISO date range, e.g. ["2024-06-01", "2024-09-30"] */
  dateRange: [string, string]
  /** Sentinel Hub data collection */
  collection?:
    | "sentinel-2-l2a"
    | "sentinel-2-l1c"
    | "sentinel-1-grd"
    | "landsat-ot-l2"
  /** Custom evalscript (V3) */
  evalscript: string
  /** Max cloud cover percent (S2 only) */
  maxCloudCoverage?: number
  /** Output format mime type */
  format?: "image/jpeg" | "image/png" | "image/tiff"
  /** Override fetch timeout in ms (default: 12 000). Use higher values in scripts. */
  timeoutMs?: number
  /** Cap the number of input scenes the mosaic draws from (Sentinel Hub dataFilter.maxCount). */
  maxSceneCount?: number
}

const DATA_TYPE: Record<NonNullable<ProcessImageOpts["collection"]>, string> = {
  "sentinel-2-l2a": "sentinel-2-l2a",
  "sentinel-2-l1c": "sentinel-2-l1c",
  "sentinel-1-grd": "sentinel-1-grd",
  "landsat-ot-l2": "landsat-ot-l2",
}

/**
 * Run a Processing API request and return raw image bytes.
 * Suitable for streaming through a Next.js Route Handler.
 */
/** Compute minimum pixels needed for each axis to stay under the S2L2A 1500 m/px cap. */
function clampPixelDimensions(
  bbox: BBox,
  requestedW: number,
  requestedH: number,
): [number, number] {
  const [minLon, minLat, maxLon, maxLat] = bbox
  const centerLat = (minLat + maxLat) / 2
  const mPerDegLon = 111_320 * Math.cos((centerLat * Math.PI) / 180)
  const mPerDegLat = 111_320
  const bboxWidthM  = Math.abs(maxLon - minLon) * mPerDegLon
  const bboxHeightM = Math.abs(maxLat - minLat) * mPerDegLat
  const MAX_M_PER_PX = 1400 // 1400 m/px — safely below the 1500 limit
  const minW = Math.ceil(bboxWidthM  / MAX_M_PER_PX)
  const minH = Math.ceil(bboxHeightM / MAX_M_PER_PX)
  return [Math.max(requestedW, minW, 256), Math.max(requestedH, minH, 256)]
}

/**
 * Statistical API has a hard raster dimension cap (2500 px per axis).
 * Keep requested spatial detail when possible, but coarsen automatically
 * for large bboxes so requests don't fail with COMMON_EXCEPTION.
 */
function getStatsResolutionDegrees(bbox: BBox, resolutionMeters: number): { resx: number; resy: number } {
  const [minLon, minLat, maxLon, maxLat] = bbox
  const widthDeg = Math.max(0.000001, Math.abs(maxLon - minLon))
  const heightDeg = Math.max(0.000001, Math.abs(maxLat - minLat))
  const metersToDeg = resolutionMeters / 111_320

  const MAX_DIM_PX = 2500
  const minResxForDim = widthDeg / MAX_DIM_PX
  const minResyForDim = heightDeg / MAX_DIM_PX

  const maxS2Deg = 0.01348
  const minDeg = 0.0001

  const resx = Math.max(minDeg, Math.min(maxS2Deg, Math.max(metersToDeg, minResxForDim)))
  const resy = Math.max(minDeg, Math.min(maxS2Deg, Math.max(metersToDeg, minResyForDim)))

  return { resx, resy }
}

export async function processImage(opts: ProcessImageOpts): Promise<{
  bytes: ArrayBuffer
  contentType: string
}> {
  const token = await getAccessToken()
  const collection = opts.collection ?? "sentinel-2-l2a"
  const format = opts.format ?? "image/jpeg"
  const [width, height] = clampPixelDimensions(opts.bbox, opts.width ?? 768, opts.height ?? 512)

  const dataFilter: Record<string, unknown> = {
    timeRange: { from: `${opts.dateRange[0]}T00:00:00Z`, to: `${opts.dateRange[1]}T23:59:59Z` },
    mosaickingOrder: "leastCC",
  }
  if (collection.startsWith("sentinel-2") && opts.maxCloudCoverage !== undefined) {
    dataFilter.maxCloudCoverage = opts.maxCloudCoverage
  }
  if (opts.maxSceneCount !== undefined) {
    dataFilter.maxCount = opts.maxSceneCount
  }

  const payload = {
    input: {
      bounds: {
        bbox: opts.bbox,
        properties: { crs: "http://www.opengis.net/def/crs/EPSG/0/4326" },
      },
      data: [
        {
          type: DATA_TYPE[collection],
          dataFilter,
        },
      ],
    },
    output: {
      width,
      height,
      responses: [{ identifier: "default", format: { type: format } }],
    },
    evalscript: opts.evalscript,
  }

  const res = await fetchWithRetry(PROCESS_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: format,
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
    cache: "no-store",
  }, { retries: 2, timeoutMs: opts.timeoutMs, label: "CDSE Processing API request" })

  if (!res.ok) {
    const text = await res.text()
    throw new Error(`CDSE Processing API failed: ${res.status} ${text}`)
  }

  return {
    bytes: await res.arrayBuffer(),
    contentType: res.headers.get("content-type") ?? format,
  }
}

export type StatsOpts = {
  bbox: BBox
  /** ISO date range */
  dateRange: [string, string]
  /** Aggregation interval, ISO 8601 duration, e.g. "P10D" */
  aggregationInterval?: string
  evalscript: string
  collection?: ProcessImageOpts["collection"]
  resolutionMeters?: number
  maxCloudCoverage?: number
  /** Optional Statistical API calculation ids for multi-output evalscripts. */
  outputIds?: string[]
  /** Override fetch timeout in ms (default: 12 000). Use higher values in scripts. */
  timeoutMs?: number
}

export type StatsResponse = {
  data: Array<{
    interval: { from: string; to: string }
    outputs: Record<
      string,
      {
        bands: Record<
          string,
          {
            stats: {
              min: number
              max: number
              mean: number
              stDev: number
              sampleCount: number
              noDataCount: number
            }
          }
        >
      }
    >
  }>
}

/**
 * Statistical API — returns aggregated index statistics over time.
 * Great for time-series of NDWI, NDVI, MNDWI, NDMI, etc.
 */
export async function getStatistics(opts: StatsOpts): Promise<StatsResponse> {
  const token = await getAccessToken()
  const collection = opts.collection ?? "sentinel-2-l2a"
  const resolution = opts.resolutionMeters ?? 60
  const { resx, resy } = getStatsResolutionDegrees(opts.bbox, resolution)

  const dataFilter: Record<string, unknown> = {}
  if (collection.startsWith("sentinel-2") && opts.maxCloudCoverage !== undefined) {
    dataFilter.maxCloudCoverage = opts.maxCloudCoverage
  }

  const payload = {
    input: {
      bounds: {
        bbox: opts.bbox,
        properties: { crs: "http://www.opengis.net/def/crs/EPSG/0/4326" },
      },
      data: [
        {
          type: DATA_TYPE[collection],
          ...(Object.keys(dataFilter).length ? { dataFilter } : {}),
        },
      ],
    },
    aggregation: {
      timeRange: { from: `${opts.dateRange[0]}T00:00:00Z`, to: `${opts.dateRange[1]}T23:59:59Z` },
      aggregationInterval: { of: opts.aggregationInterval ?? "P10D" },
      // resx/resy are in degrees for EPSG:4326, and are auto-coarsened for
      // large bboxes to respect Statistical API pixel-dimension limits.
      resx,
      resy,
      evalscript: opts.evalscript,
    },
    calculations: Object.fromEntries((opts.outputIds ?? ["default"]).map((id) => [id, {}])),
  }

  const res = await fetchWithRetry(STATS_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
    cache: "no-store",
  }, { retries: 2, timeoutMs: opts.timeoutMs, label: "CDSE Statistical API request" })

  if (!res.ok) {
    const text = await res.text()
    throw new Error(`CDSE Statistical API failed: ${res.status} ${text}`)
  }

  return (await res.json()) as StatsResponse
}

/**
 * STAC catalog search — returns matching scene items.
 * Used for traceability / audit trail (scene IDs, acquisition timestamps).
 */
export type StacItem = {
  id: string
  properties: {
    datetime: string
    "eo:cloud_cover"?: number
    platform?: string
    [k: string]: unknown
  }
  collection: string
  bbox?: number[]
  assets?: Record<string, { href: string; type?: string; title?: string }>
}

export async function searchStac(opts: {
  bbox: BBox
  dateRange: [string, string]
  collections?: string[]
  limit?: number
}): Promise<StacItem[]> {
  const body = {
    bbox: opts.bbox,
    datetime: `${opts.dateRange[0]}T00:00:00Z/${opts.dateRange[1]}T23:59:59Z`,
    collections: opts.collections ?? ["SENTINEL-2"],
    limit: opts.limit ?? 10,
  }

  const res = await fetchWithRetry(`${STAC_URL}/search`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(body),
    // STAC catalog is public — no auth required, but cache briefly to be polite.
    next: { revalidate: 300 },
  }, { retries: 1, label: "CDSE STAC search" })

  if (!res.ok) {
    const text = await res.text()
    throw new Error(`CDSE STAC search failed: ${res.status} ${text}`)
  }

  const json = (await res.json()) as { features?: StacItem[] }
  return json.features ?? []
}

/* ───────────────────────────── Evalscripts ───────────────────────────── */

/** Sentinel-2 true colour, atmospheric-corrected (L2A). */
export const EVALSCRIPT_TRUE_COLOR = `//VERSION=3
function setup() {
  return {
    input: ["B02","B03","B04","dataMask"],
    output: { bands: 3, sampleType: "AUTO" }
  };
}
function evaluatePixel(s) {
  const gain = 2.5;
  return [s.B04 * gain, s.B03 * gain, s.B02 * gain];
}`

/** NDWI (McFeeters): water content / surface water extent. */
export const EVALSCRIPT_NDWI = `//VERSION=3
function setup() {
  return {
    input: ["B03","B08","dataMask"],
    output: { bands: 4 }
  };
}
const ramp = [
  [-1.0, 0xa50026],
  [-0.2, 0xf46d43],
  [ 0.0, 0xfee08b],
  [ 0.2, 0xabd9e9],
  [ 0.5, 0x4575b4],
  [ 1.0, 0x313695],
];
function hex(c){ return [((c>>16)&255)/255, ((c>>8)&255)/255, (c&255)/255]; }
function lerp(a,b,t){ return a+(b-a)*t; }
function color(v){
  for (let i=0;i<ramp.length-1;i++){
    const [x0,c0] = ramp[i], [x1,c1] = ramp[i+1];
    if (v>=x0 && v<=x1){
      const t=(v-x0)/(x1-x0);
      const a=hex(c0), b=hex(c1);
      return [lerp(a[0],b[0],t), lerp(a[1],b[1],t), lerp(a[2],b[2],t)];
    }
  }
  return hex(ramp[ramp.length-1][1]);
}
function evaluatePixel(s){
  const ndwi = (s.B03 - s.B08) / (s.B03 + s.B08);
  const c = color(ndwi);
  return [c[0], c[1], c[2], s.dataMask];
}`

/** NDVI: vegetation vigour around riparian / asset buffer. */
export const EVALSCRIPT_NDVI = `//VERSION=3
function setup() {
  return {
    input: ["B04","B08","dataMask"],
    output: { bands: 4 }
  };
}
const ramp = [
  [-1.0, 0x6e1c00],
  [ 0.0, 0xd8d8d8],
  [ 0.2, 0xe8e08c],
  [ 0.4, 0x7fbf6a],
  [ 0.7, 0x1a7a2e],
  [ 1.0, 0x004812],
];
function hex(c){ return [((c>>16)&255)/255, ((c>>8)&255)/255, (c&255)/255]; }
function lerp(a,b,t){ return a+(b-a)*t; }
function color(v){
  for (let i=0;i<ramp.length-1;i++){
    const [x0,c0] = ramp[i], [x1,c1] = ramp[i+1];
    if (v>=x0 && v<=x1){
      const t=(v-x0)/(x1-x0);
      const a=hex(c0), b=hex(c1);
      return [lerp(a[0],b[0],t), lerp(a[1],b[1],t), lerp(a[2],b[2],t)];
    }
  }
  return hex(ramp[ramp.length-1][1]);
}
function evaluatePixel(s){
  const ndvi = (s.B08 - s.B04) / (s.B08 + s.B04);
  const c = color(ndvi);
  return [c[0], c[1], c[2], s.dataMask];
}`

/** MNDWI: surface-water emphasis using SWIR. */
export const EVALSCRIPT_MNDWI = `//VERSION=3
function setup() {
  return {
    input: ["B03","B11","dataMask"],
    output: { bands: 4 }
  };
}
function evaluatePixel(s){
  const v = (s.B03 - s.B11) / (s.B03 + s.B11);
  // simple blue colourramp
  const r = Math.max(0, 1 - (v + 1));
  const g = 0.5 + 0.4 * v;
  const b = 0.5 + 0.5 * v;
  return [r, g, b, s.dataMask];
}`

/* ───────────── Statistical API evalscripts (single-band float) ───────────── */

export const STATS_EVALSCRIPT_NDWI = `//VERSION=3
function setup() {
  return {
    input: [{ bands: ["B03","B08","dataMask"] }],
    output: [
      { id: "ndwi", bands: 1, sampleType: "FLOAT32" },
      { id: "dataMask", bands: 1 }
    ]
  };
}
function evaluatePixel(s){
  const ndwi = (s.B03 - s.B08) / (s.B03 + s.B08);
  return { ndwi: [ndwi], dataMask: [s.dataMask] };
}`

export const STATS_EVALSCRIPT_NDVI = `//VERSION=3
function setup() {
  return {
    input: [{ bands: ["B04","B08","dataMask"] }],
    output: [
      { id: "ndvi", bands: 1, sampleType: "FLOAT32" },
      { id: "dataMask", bands: 1 }
    ]
  };
}
function evaluatePixel(s){
  const ndvi = (s.B08 - s.B04) / (s.B08 + s.B04);
  return { ndvi: [ndvi], dataMask: [s.dataMask] };
}`

export const STATS_EVALSCRIPT_NDMI = `//VERSION=3
function setup() {
  return {
    input: [{ bands: ["B08","B11","dataMask"] }],
    output: [
      { id: "ndmi", bands: 1, sampleType: "FLOAT32" },
      { id: "dataMask", bands: 1 }
    ]
  };
}
function evaluatePixel(s){
  const ndmi = (s.B08 - s.B11) / (s.B08 + s.B11);
  return { ndmi: [ndmi], dataMask: [s.dataMask] };
}`

/**
 * Turbidity proxy evalscript — Nechad 2010 simplified.
 *
 * Uses B04 (Red, 665 nm) mean reflectance as a proxy for Total Suspended Matter.
 * Output is raw B04 reflectance (0–1); caller normalises to 0–100 quality score.
 * Higher B04 → more turbid / more suspended sediment.
 */
export const STATS_EVALSCRIPT_TURBIDITY = `//VERSION=3
function setup() {
  return {
    input: [{ bands: ["B04","dataMask"] }],
    output: [
      { id: "turbidity", bands: 1, sampleType: "FLOAT32" },
      { id: "dataMask", bands: 1 }
    ]
  };
}
function evaluatePixel(s){
  // Return raw B04 reflectance; Nechad TSM = A * rw / (1 - rw/C) + B
  // with A=610.94, C=0.2324, B=0.2115 for 665 nm (applied in scoring layer).
  return { turbidity: [s.B04], dataMask: [s.dataMask] };
}`

/**
 * Chlorophyll-a proxy evalscript — red-edge ratio (B05/B04).
 *
 * B05 (705 nm) is sensitive to chlorophyll absorption; B04 (665 nm) is the
 * red reference. Ratio > 1.5 indicates elevated phytoplankton; > 2.5 suggests
 * algal bloom conditions. Output is the ratio value for the scoring layer.
 */
export const STATS_EVALSCRIPT_CHLA_PROXY = `//VERSION=3
function setup() {
  return {
    input: [{ bands: ["B04","B05","dataMask"] }],
    output: [
      { id: "chla", bands: 1, sampleType: "FLOAT32" },
      { id: "dataMask", bands: 1 }
    ]
  };
}
function evaluatePixel(s){
  const ratio = s.B04 > 0.001 ? s.B05 / s.B04 : 0;
  return { chla: [ratio], dataMask: [s.dataMask] };
}`
