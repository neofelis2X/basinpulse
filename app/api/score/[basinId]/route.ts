import { NextResponse } from "next/server"
import { getLiveScoreForBasin } from "@/lib/live-score"

export const runtime = "nodejs"
export const revalidate = 3600

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ basinId: string }> },
) {
  const { basinId } = await params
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
