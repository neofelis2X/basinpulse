/**
 * Open-Meteo Archive API — precipitation percentile computation.
 *
 * Computes a 30-day precipitation percentile against the 1991–2020 ERA5
 * climatological baseline, for the same calendar window in each year.
 *
 * API: https://archive-api.open-meteo.com/v1/archive  (free, no API key)
 * Data source: ECMWF ERA5 reanalysis (gold-standard historical climate)
 */

const ARCHIVE_URL = "https://archive-api.open-meteo.com/v1/archive"

type DailyPoint = { date: string; precip: number }

async function fetchDailyPrecip(
  lat: number,
  lon: number,
  startDate: string,
  endDate: string,
): Promise<DailyPoint[]> {
  const url = new URL(ARCHIVE_URL)
  url.searchParams.set("latitude", lat.toFixed(4))
  url.searchParams.set("longitude", lon.toFixed(4))
  url.searchParams.set("start_date", startDate)
  url.searchParams.set("end_date", endDate)
  url.searchParams.set("daily", "precipitation_sum")
  url.searchParams.set("timezone", "UTC")

  const res = await fetch(url.toString(), { signal: AbortSignal.timeout(30_000) })
  if (!res.ok) {
    const text = await res.text().catch(() => "")
    throw new Error(`Open-Meteo ${res.status}: ${text.slice(0, 200)}`)
  }

  const json = await res.json()
  const times: string[] = json.daily?.time ?? []
  const precips: (number | null)[] = json.daily?.precipitation_sum ?? []
  return times.map((date, i) => ({ date, precip: precips[i] ?? 0 }))
}

function sumPrecip(points: DailyPoint[]): number {
  return points.reduce((s, p) => s + p.precip, 0)
}

function toISODate(d: Date): string {
  return d.toISOString().slice(0, 10)
}

/**
 * Returns the precipitation percentile (0–100) for the 30-day window ending
 * on `referenceDate`, relative to the 1991–2020 ERA5 climatological baseline.
 *
 * - 50 = median (no anomaly)
 * - <10 = severe drought
 * - >90 = severe flood / extreme wet
 *
 * Returns 50 on any API failure (safe neutral fallback).
 */
export async function getPrecipPercentile(
  lat: number,
  lon: number,
  referenceDate: Date = new Date(),
): Promise<number> {
  try {
    // Use yesterday as the end date to ensure data availability
    const toDate = new Date(referenceDate)
    toDate.setUTCDate(toDate.getUTCDate() - 1)
    const fromDate = new Date(toDate)
    fromDate.setUTCDate(fromDate.getUTCDate() - 29)

    const currentFrom = toISODate(fromDate)
    const currentTo = toISODate(toDate)

    // Fetch current window and full 1991–2020 climatology in parallel
    const [currentPoints, histPoints] = await Promise.all([
      fetchDailyPrecip(lat, lon, currentFrom, currentTo),
      fetchDailyPrecip(lat, lon, "1991-01-01", "2020-12-31"),
    ])

    const currentSum = sumPrecip(currentPoints)

    // For each of the 30 climatology years, extract the same calendar window
    const month = toDate.getUTCMonth()
    const day = toDate.getUTCDate()
    const historicalSums: number[] = []

    for (let year = 1991; year <= 2020; year++) {
      const yearEnd = new Date(Date.UTC(year, month, day))
      const yearStart = new Date(yearEnd)
      yearStart.setUTCDate(yearStart.getUTCDate() - 29)

      const startStr = toISODate(yearStart)
      const endStr = toISODate(yearEnd)

      const window = histPoints.filter((p) => p.date >= startStr && p.date <= endStr)
      // Require at least 25 of 30 days (allows for leap-year edge cases)
      if (window.length >= 25) {
        historicalSums.push(sumPrecip(window))
      }
    }

    if (historicalSums.length < 10) return 50

    historicalSums.sort((a, b) => a - b)
    const rank = historicalSums.filter((v) => v <= currentSum).length
    const percentile = Math.round((rank / historicalSums.length) * 100)
    // Clamp to 1–99 so precipScore never returns exactly 0 or 100 from neutral data
    return Math.max(1, Math.min(99, percentile))
  } catch {
    return 50
  }
}
