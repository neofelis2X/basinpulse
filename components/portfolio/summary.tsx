import { BASINS } from "@/lib/basins"
import type { LiveScoreResponse } from "@/lib/live-score"
import { TrendingDown, TrendingUp, Droplets, AlertTriangle, ShieldCheck } from "lucide-react"

export function PortfolioSummary({ scores = [] }: { scores?: LiveScoreResponse[] }) {
  const byBasin = new Map(scores.map((score) => [score.basinId, score]))
  const basins = BASINS.map((basin) => {
    const score = byBasin.get(basin.id)
    return score
      ? { ...basin, score: score.headline.score, status: score.headline.status, trend: score.headline.trend }
      : basin
  })
  const total = basins.length
  const red = basins.filter((b) => b.status === "red").length
  const amber = basins.filter((b) => b.status === "amber").length
  const green = basins.filter((b) => b.status === "green").length
  const exposureUsdM = BASINS.flatMap((b) => b.assets).reduce((s, a) => s + a.exposureUsdM, 0)
  const meanScore = Math.round(basins.reduce((s, b) => s + b.score, 0) / total)
  const meanTrend = Math.round((basins.reduce((s, b) => s + b.trend, 0) / total) * 10) / 10

  const cards = [
    {
      icon: Droplets,
      label: "Mean Basin Health",
      value: meanScore.toString(),
      sub: (
        <span
          className={
            meanTrend < 0 ? "text-[var(--rag-red)]" : meanTrend > 0 ? "text-[var(--rag-green)]" : ""
          }
        >
          {meanTrend > 0 ? "+" : ""}
          {meanTrend} vs. prior 12m
        </span>
      ),
      tone: "primary" as const,
    },
    {
      icon: AlertTriangle,
      label: "Critical basins",
      value: red.toString(),
      sub: `${amber} at risk · ${green} on track`,
      tone: "red" as const,
    },
    {
      icon: TrendingDown,
      label: "Exposure at risk",
      value: `$${exposureUsdM}M`,
      sub: "Sum of asset exposure in Red + Amber",
      tone: "amber" as const,
    },
    {
      icon: ShieldCheck,
      label: "Disclosures supported",
      value: "4",
      sub: "CSRD · CSDDD · SBTN · TNFD",
      tone: "green" as const,
    },
  ]

  return (
    <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-4">
      {cards.map((c) => (
        <div key={c.label} className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-wider text-muted-foreground">{c.label}</span>
            <span className={toneClass(c.tone)}>
              <c.icon className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 text-3xl font-semibold tracking-tight">{c.value}</div>
          <div className="mt-1 text-xs text-muted-foreground">{c.sub}</div>
        </div>
      ))}
    </div>
  )
}

function toneClass(tone: "primary" | "red" | "amber" | "green") {
  switch (tone) {
    case "primary":
      return "text-primary"
    case "red":
      return "text-[var(--rag-red)]"
    case "amber":
      return "text-[var(--rag-amber)]"
    case "green":
      return "text-[var(--rag-green)]"
  }
}

export { TrendingUp }
