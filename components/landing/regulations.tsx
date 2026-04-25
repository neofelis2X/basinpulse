const FRAMEWORKS = [
  {
    code: "CSRD",
    name: "Corporate Sustainability Reporting Directive",
    standard: "ESRS E3 — Water & marine resources",
    body: "Datapoint-level mapping for E3-1 to E3-5: water consumption, withdrawals from areas of water stress, water intensity per net revenue, and management policies.",
    items: ["E3-4 metrics", "Water-stress site flags", "Audit trail per pixel"],
  },
  {
    code: "CSDDD",
    name: "Corporate Sustainability Due Diligence Directive",
    standard: "Value-chain water risk",
    body: "Identify, prevent and mitigate adverse water-related impacts across own operations and Tier-1 suppliers. Continuous monitoring satisfies the periodic re-assessment duty.",
    items: ["Tier-1 basin exposure", "Adverse-impact register", "Remediation tracking"],
  },
  {
    code: "SBTN",
    name: "Science Based Targets for Nature",
    standard: "Freshwater module",
    body: "Inputs for steps 2 (Interpret & Prioritise) and 3 (Measure, Set & Disclose). BasinPulse aligns with the SBTN water-quantity and water-quality target methodologies.",
    items: ["Quantity targets", "Quality targets", "Basin prioritisation"],
  },
  {
    code: "TNFD",
    name: "Taskforce on Nature-related Financial Disclosures",
    standard: "LEAP — Locate, Evaluate, Assess, Prepare",
    body: "Sensitive-location screening at sub-basin resolution. Direct evidence for the L1, L2 and L3 indicators and for nature-related dependencies on freshwater.",
    items: ["Sensitive locations", "Dependency mapping", "Scenario overlays"],
  },
]

export function Regulations() {
  return (
    <section id="regulations" className="border-b border-border/60 bg-muted/30">
      <div className="mx-auto max-w-7xl px-4 py-20 md:px-6 md:py-28">
        <div className="flex max-w-2xl flex-col gap-4">
          <span className="text-xs font-medium uppercase tracking-[0.2em] text-primary">
            Regulatory alignment
          </span>
          <h2 className="text-balance text-3xl font-semibold tracking-tight md:text-4xl">
            One source of truth for every water disclosure on your roadmap.
          </h2>
          <p className="text-pretty text-base leading-relaxed text-muted-foreground">
            Every metric, threshold and location flag in BasinPulse is mapped to a specific datapoint in the
            major sustainability frameworks &mdash; so your reporting team stops translating and starts shipping.
          </p>
        </div>

        <div className="mt-12 grid gap-4 md:grid-cols-2">
          {FRAMEWORKS.map((f) => (
            <div key={f.code} className="rounded-xl border border-border bg-card p-6">
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="font-mono text-sm font-semibold tracking-wide text-primary">{f.code}</h3>
                <span className="text-[11px] uppercase tracking-wider text-muted-foreground">
                  {f.standard}
                </span>
              </div>
              <div className="mt-1 text-base font-semibold tracking-tight">{f.name}</div>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{f.body}</p>
              <ul className="mt-4 flex flex-wrap gap-2">
                {f.items.map((it) => (
                  <li
                    key={it}
                    className="rounded-md border border-border bg-background px-2 py-1 text-[11px] text-muted-foreground"
                  >
                    {it}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
