import type { Basin } from "@/lib/basins"
import type { DerivedAlert } from "@/lib/live-score"
import { CloudRain, Droplets, FileText, Leaf, Skull } from "lucide-react"

const ICONS = {
  drought: Droplets,
  flood: CloudRain,
  pollution: Skull,
  habitat: Leaf,
  regulatory: FileText,
} as const

const TONE = {
  drought: "text-[var(--rag-amber)] bg-[var(--rag-amber)]/10",
  flood: "text-[var(--chart-2)] bg-[var(--chart-2)]/10",
  pollution: "text-[var(--rag-red)] bg-[var(--rag-red)]/10",
  habitat: "text-[var(--rag-green)] bg-[var(--rag-green)]/10",
  regulatory: "text-primary bg-primary/10",
} as const

export function SignalsFeed({ signals, alerts = [] }: { signals: Basin["signals"]; alerts?: DerivedAlert[] }) {
  const rows = [
    ...alerts.map((alert) => ({
      kind: alert.kind,
      summary: `${alert.title}: ${alert.summary}`,
      date: alert.date,
    })),
    ...signals,
  ]

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="border-b border-border bg-muted/40 px-4 py-2.5">
        <div className="text-sm font-semibold">Signals &amp; events</div>
        <div className="text-xs text-muted-foreground">Detected anomalies and regulatory triggers</div>
      </div>
      <ul className="divide-y divide-border">
        {rows.map((s, i) => {
          const Icon = ICONS[s.kind]
          return (
            <li key={i} className="flex items-start gap-3 px-4 py-3">
              <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${TONE[s.kind]}`}>
                <Icon className="h-3.5 w-3.5" />
              </span>
              <div className="flex flex-1 flex-col gap-0.5">
                <span className="text-sm leading-snug">{s.summary}</span>
                <span className="font-mono text-[11px] text-muted-foreground">
                  {s.kind} &middot; {s.date}
                </span>
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
