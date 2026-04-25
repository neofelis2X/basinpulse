import { Globe2, ScanSearch, FileCheck2 } from "lucide-react"

const DIFFERENTIATORS = [
  {
    icon: Globe2,
    title: "100% EU Space DNA",
    body: "Copernicus + Galileo — the same data the EU uses to monitor its own policy goals. Provably open, provably unbiased.",
  },
  {
    icon: ScanSearch,
    title: "Pixel-to-portfolio audit chain",
    body: "Every BHS traces to a specific STAC scene, evalscript version, and 10 m footprint. Auditors can replay it.",
  },
  {
    icon: FileCheck2,
    title: "Disclosure-native outputs",
    body: "ESRS E3 datapoints, TNFD LEAP evidence, SBTN target inputs — pre-formatted, not translated by hand.",
  },
]

const TABLE = [
  { feature: "Satellite-verified", bp: "✓", self: "✗", vendor: "Partial" },
  { feature: "EU Space Programme only", bp: "✓", self: "✗", vendor: "✗" },
  { feature: "Pixel-level audit trail", bp: "✓", self: "✗", vendor: "✗" },
  { feature: "CSRD E3 datapoint mapping", bp: "✓", self: "Manual", vendor: "Partial" },
  { feature: "Update cadence", bp: "5–6 days", self: "Annual", vendor: "Monthly" },
]

export function Slide07WhyWins() {
  return (
    <div className="flex h-full flex-col justify-center gap-8 px-16 py-10">
      <div className="flex flex-col gap-3 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <span className="text-[11px] font-semibold uppercase tracking-[0.25em] text-primary">
          Why BasinPulse Wins
        </span>
        <h2 className="text-4xl font-semibold tracking-tight leading-tight">
          Independent. Verifiable. Regulatory-grade. The alternatives can't say the same.
        </h2>
      </div>

      <div className="grid grid-cols-2 gap-8 animate-in fade-in slide-in-from-bottom-4 duration-500 delay-150">
        {/* Left: differentiators */}
        <div className="flex flex-col gap-4">
          {DIFFERENTIATORS.map((d) => (
            <div key={d.title} className="flex items-start gap-4 rounded-xl border border-border bg-card/50 p-4">
              <d.icon className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
              <div>
                <div className="text-sm font-semibold">{d.title}</div>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{d.body}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Right: comparison table */}
        <div className="overflow-hidden rounded-xl border border-border">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40">
                <th className="px-4 py-2.5 text-left text-xs font-medium text-muted-foreground">Feature</th>
                <th className="px-3 py-2.5 text-center text-xs font-semibold text-primary">BasinPulse</th>
                <th className="px-3 py-2.5 text-center text-xs font-medium text-muted-foreground">Self-report</th>
                <th className="px-3 py-2.5 text-center text-xs font-medium text-muted-foreground">ESG vendors</th>
              </tr>
            </thead>
            <tbody>
              {TABLE.map((row, i) => (
                <tr key={row.feature} className={i % 2 === 0 ? "bg-card/30" : ""}>
                  <td className="px-4 py-2.5 text-xs text-muted-foreground">{row.feature}</td>
                  <td className={`px-3 py-2.5 text-center text-xs font-semibold ${
                    row.bp === "✓" ? "text-[var(--rag-green)]" : "text-primary"
                  }`}>{row.bp}</td>
                  <td className={`px-3 py-2.5 text-center text-xs ${
                    row.self === "✗" ? "text-[var(--rag-red)]" : "text-muted-foreground"
                  }`}>{row.self}</td>
                  <td className={`px-3 py-2.5 text-center text-xs ${
                    row.vendor === "✗" ? "text-[var(--rag-red)]" : "text-muted-foreground"
                  }`}>{row.vendor}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
