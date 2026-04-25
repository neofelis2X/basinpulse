import { SiteHeader } from "@/components/site-header"
import { SiteFooter } from "@/components/site-footer"
import { BasinCompare } from "@/components/compare/basin-compare"

export const metadata = {
  title: "Basin Comparison · BasinPulse",
  description: "Side-by-side Sentinel-powered health comparison across priority sourcing basins.",
}

export default function ComparePage() {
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
              Doñana vs. Murray-Darling
            </h1>
            <p className="mt-2 max-w-2xl text-pretty text-sm text-muted-foreground">
              Two critical agricultural sourcing basins. Same pressure pattern — aquifer overabstraction,
              irrigation expansion, habitat degradation — separated by 17 000 km. Both supply European
              retail shelves.
            </p>
          </div>
        </div>
        <div className="mx-auto max-w-7xl px-4 py-10 md:px-6 md:py-12">
          <BasinCompare />
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
