import { NextResponse } from "next/server"
import { isLiveDataEnabled } from "@/lib/cdse"
import { getLiveScoreForBasin } from "@/lib/live-score"
import { getScoreSnapshot } from "@/lib/score-snapshots"

export const runtime = "nodejs"
export const revalidate = 3600

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ basinId: string }> },
) {
  const { basinId } = await params

  // When live data is disabled, serve the pre-fetched snapshot (live or demo).
  if (!isLiveDataEnabled()) {
    const snapshot = getScoreSnapshot(basinId)
    if (!snapshot) {
      return NextResponse.json({ error: `No score data for basin '${basinId}'` }, { status: 404 })
    }
    return NextResponse.json(snapshot, {
      headers: {
        "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800",
        "X-BasinPulse-Source": snapshot.sourceMode,
      },
    })
  }

  const score = await getLiveScoreForBasin(basinId)
  if (!score) {
    return NextResponse.json({ error: `No score inputs for basin '${basinId}'` }, { status: 404 })
  }

  return NextResponse.json(score, {
    headers: {
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
      "X-BasinPulse-Source": score.sourceMode,
    },
  })
}
