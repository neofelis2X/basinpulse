import { notFound } from "next/navigation"
import { BASINS, getBasin } from "@/lib/basins"
import { BasinClientView } from "@/components/client/basin-client-view"
import { getScoreSnapshot } from "@/lib/score-snapshots"

export function generateStaticParams() {
  return BASINS.map((b) => ({ basinId: b.id }))
}

export async function generateMetadata({ params }: { params: Promise<{ basinId: string }> }) {
  const { basinId } = await params
  const b = getBasin(basinId)
  if (!b) return { title: "Basin Report · BasinPulse" }
  return {
    title: `${b.name} — Water Risk Report · BasinPulse`,
    description: `Corporate water stewardship report for ${b.name}. Basin Health Score: ${b.score}/100.`,
  }
}

export default async function ClientBasinPage({
  params,
}: {
  params: Promise<{ basinId: string }>
}) {
  const { basinId } = await params
  const basin = getBasin(basinId)
  if (!basin) notFound()
  const scoreSnapshot = getScoreSnapshot(basinId)
  return <BasinClientView basin={basin} liveScore={scoreSnapshot ?? undefined} />
}
