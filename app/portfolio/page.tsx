import { SiteHeader } from "@/components/site-header"
import { SiteFooter } from "@/components/site-footer"
import { PortfolioSummary } from "@/components/portfolio/summary"
import { BasinGrid } from "@/components/portfolio/basin-grid"
import { AssetTable } from "@/components/portfolio/asset-table"
import { Bell, Download, Filter } from "lucide-react"
import { Button } from "@/components/ui/button"
import { getAllScoreSnapshots } from "@/lib/score-snapshots"

export const metadata = {
  title: "Portfolio · BasinPulse",
  description: "Pixel-verified river basin status across the customer asset portfolio.",
}

export default async function PortfolioPage() {
  const scores = getAllScoreSnapshots()
  const generatedAt = scores[0]?.snapshot.generatedAt

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader showOpenPortfolio={false} />
      <main className="flex-1">
        <div className="border-b border-border/60 bg-muted/30">
          <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-8 md:flex-row md:items-end md:justify-between md:px-6">
            <div className="flex flex-col gap-2">
              <span className="text-xs font-medium uppercase tracking-[0.2em] text-primary">
                Portfolio
              </span>
              <h1 className="text-balance text-3xl font-semibold tracking-tight md:text-4xl">
                Global water-risk view
              </h1>
              <p className="max-w-2xl text-pretty text-sm text-muted-foreground">
                Basin Health Scores and asset-level exposure across the operating footprint,
                tuned for fast navigation and clear risk prioritization.
              </p>
              {generatedAt && (
                <p className="font-mono text-[11px] text-muted-foreground">
                  Snapshot updated {generatedAt.slice(0, 19)}Z
                </p>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm">
                <Filter className="mr-1.5 h-3.5 w-3.5" />
                Filters
              </Button>
              <Button variant="outline" size="sm">
                <Bell className="mr-1.5 h-3.5 w-3.5" />
                Alerts
              </Button>
              <Button size="sm">
                <Download className="mr-1.5 h-3.5 w-3.5" />
                Export ESRS E3
              </Button>
            </div>
          </div>
        </div>

        <div className="mx-auto flex max-w-7xl flex-col gap-10 px-4 py-10 md:px-6 md:py-12">
          <PortfolioSummary scores={scores} />

          <section className="flex flex-col gap-4">
            <header className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3">
              <h2 className="text-lg font-semibold tracking-tight">Basins</h2>
              <span className="text-xs text-muted-foreground sm:text-right">
                Click a basin to drill into sub-indices, scenes and signals.
              </span>
            </header>
            <BasinGrid scores={scores} />
          </section>

          <section className="flex flex-col gap-4">
            <header className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3">
              <h2 className="text-lg font-semibold tracking-tight">Asset register</h2>
              <span className="text-xs text-muted-foreground sm:text-right">
                Sorted by Basin Health Score (most exposed first).
              </span>
            </header>
            <AssetTable scores={scores} />
          </section>
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
