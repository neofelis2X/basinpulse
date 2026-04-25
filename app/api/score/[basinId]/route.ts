import { NextResponse } from "next/server"
import { computeBHS, getDemoInputs } from "@/lib/score"

export async function GET(
  _req: Request,
  { params }: { params: { basinId: string } },
) {
  const { basinId } = params
  const inputs = getDemoInputs(basinId)

  if (!inputs) {
    return NextResponse.json({ error: `No score inputs for basin '${basinId}'` }, { status: 404 })
  }

  const result = computeBHS(inputs, "hackathon")

  return NextResponse.json({
    basinId,
    ...result,
    methodology: "bhs-v0.4.2",
    mode: "hackathon",
    weights: { quantity: 0.45, habitat: 0.35, quality: 0.20 },
    dataSource: "Sentinel-2 CDSE · ERA5 CDS · Galileo/EGNOS",
    computedAt: new Date().toISOString(),
  })
}
