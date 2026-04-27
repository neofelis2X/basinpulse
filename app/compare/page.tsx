import { SiteHeader } from "@/components/site-header"
import { SiteFooter } from "@/components/site-footer"
import { BasinCompare } from "@/components/compare/basin-compare"
import { CompareBasinControls } from "@/components/compare/compare-basin-controls"
import { BASINS, getBasin } from "@/lib/basins"
import { getScoreSnapshot } from "@/lib/score-snapshots"

const VALID_IDS = new Set(BASINS.map((b) => b.id))
const DEFAULT_A = "rhine"
const DEFAULT_B = "danube"

function firstParam(v: string | string[] | undefined): string | undefined {
  if (Array.isArray(v)) return v[0]
  return v
}

function resolveComparePair(
  rawA: string | string[] | undefined,
  rawB: string | string[] | undefined,
): [string, string] {
  const a = firstParam(rawA)
  const b = firstParam(rawB)
  let idA = a && VALID_IDS.has(a) ? a : DEFAULT_A
  let idB = b && VALID_IDS.has(b) ? b : DEFAULT_B
  if (idA === idB) {
    idB = BASINS.find((x) => x.id !== idA)?.id ?? DEFAULT_B
  }
  return [idA, idB]
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ a?: string | string[]; b?: string | string[] }>
}) {
  const sp = await searchParams
  const [idA, idB] = resolveComparePair(sp.a, sp.b)
  const ba = getBasin(idA)
  const bb = getBasin(idB)
  const title =
    ba && bb
      ? `${ba.name} vs. ${bb.name} · BasinPulse`
      : "Basin Comparison · BasinPulse"
  return {
    title,
    description:
      "Side-by-side Sentinel-powered health comparison across sourcing basins. Pick any two basins from the catalog.",
  }
}

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ a?: string | string[]; b?: string | string[] }>
}) {
  const sp = await searchParams
  const [basinIdA, basinIdB] = resolveComparePair(sp.a, sp.b)
  const scores = [basinIdA, basinIdB]
    .map((id) => getScoreSnapshot(id))
    .filter((score): score is NonNullable<typeof score> => Boolean(score))

  const ba = getBasin(basinIdA)
  const bb = getBasin(basinIdB)

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">
        <div className="border-b border-border/60 bg-muted/30">
          <div className="mx-auto max-w-7xl px-4 py-8 md:px-6">
            <span className="text-xs font-medium uppercase tracking-[0.2em] text-primary">
              Basin comparison
            </span>
            <h1 className="mt-2 text-balance text-3xl font-semibold tracking-tight md:text-4xl">
              {ba && bb ? (
                <>
                  {ba.name} <span className="text-muted-foreground">vs.</span> {bb.name}
                </>
              ) : (
                "Compare basins"
              )}
            </h1>
            <p className="mt-2 max-w-2xl text-pretty text-sm text-muted-foreground">
              Same Basin Health Score methodology and Sentinel-2 sub-indices for any pair in the
              catalog. Use the selectors to compare sourcing basins side by side.
            </p>
          </div>
        </div>
        <div className="mx-auto max-w-7xl px-4 py-10 md:px-6 md:py-12">
          <CompareBasinControls basinIdA={basinIdA} basinIdB={basinIdB} />
          <BasinCompare basinIds={[basinIdA, basinIdB]} scores={scores} />
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
