"use client"

import { useState } from "react"
import Link from "next/link"
import { BASINS } from "@/lib/basins"
import { RagPill } from "@/components/rag-pill"
import { Button } from "@/components/ui/button"
import { ArrowRight, ArrowLeft, CheckCircle2, Building2, Wheat, MapPin } from "lucide-react"

// Commodity → basin mapping
const COMMODITY_BASINS: Record<string, string[]> = {
  "Strawberries / berries":   ["donana"],
  "Tomatoes":                 ["donana"],
  "Almonds":                  ["murray-darling", "colorado"],
  "Citrus (oranges, lemons)": ["murray-darling", "colorado", "indus"],
  "Grapes / wine":            ["rhine", "murray-darling"],
  "Rice":                     ["mekong", "indus"],
  "Coffee / cocoa":           ["amazon"],
  "Avocados":                 ["donana", "colorado"],
  "Dairy / feed crops":       ["murray-darling", "rhine"],
  "Olive oil":                ["donana"],
}

const SECTORS = [
  "Food retail",
  "FMCG / food manufacturing",
  "Beverage",
  "Agricultural trading",
  "Hospitality / food service",
  "Other",
]

const DEMO_COMPANIES = ["ALDI", "Carrefour", "Tesco", "Lidl", "Danone", "Nestlé"]

type Step = "company" | "commodities" | "results"

export function CompanySetup() {
  const [step, setStep] = useState<Step>("company")
  const [company, setCompany] = useState("")
  const [sector, setSector] = useState(SECTORS[0])
  const [selected, setSelected] = useState<Set<string>>(new Set())

  const affectedBasinIds = new Set(
    [...selected].flatMap((c) => COMMODITY_BASINS[c] ?? []),
  )
  const affectedBasins = [...affectedBasinIds]
    .map((id) => BASINS.find((b) => b.id === id)!)
    .filter(Boolean)
    .sort((a, b) => a.score - b.score) // worst first

  const totalExposure = affectedBasins
    .flatMap((b) => b.assets)
    .reduce((s, a) => s + a.exposureUsdM, 0)

  const redCount = affectedBasins.filter((b) => b.status === "red").length

  function toggle(c: string) {
    setSelected((prev) => {
      const next = new Set(prev)
      next.has(c) ? next.delete(c) : next.add(c)
      return next
    })
  }

  return (
    <div className="flex flex-col gap-8">
      {/* Step indicator */}
      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        {(["company", "commodities", "results"] as Step[]).map((s, i) => (
          <div key={s} className="flex items-center gap-2">
            <span
              className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-semibold ${
                step === s
                  ? "bg-primary text-primary-foreground"
                  : affectedBasins.length > 0 && i < ["company", "commodities", "results"].indexOf(step)
                    ? "bg-primary/20 text-primary"
                    : "bg-muted text-muted-foreground"
              }`}
            >
              {i + 1}
            </span>
            <span className={step === s ? "text-foreground font-medium" : ""}>
              {s === "company" ? "Company" : s === "commodities" ? "What you source" : "Basin intelligence"}
            </span>
            {i < 2 && <span className="text-border">›</span>}
          </div>
        ))}
      </div>

      {/* Step 1: Company */}
      {step === "company" && (
        <div className="flex flex-col gap-6 rounded-xl border border-border bg-card p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-md bg-primary/10 text-primary">
              <Building2 className="h-5 w-5" />
            </span>
            <div>
              <div className="font-semibold">Company information</div>
              <div className="text-xs text-muted-foreground">Takes 30 seconds</div>
            </div>
          </div>

          <div className="flex flex-col gap-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                Company name
              </label>
              <input
                type="text"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="e.g. ALDI Süd"
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none ring-offset-background focus:ring-2 focus:ring-primary focus:ring-offset-2"
              />
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {DEMO_COMPANIES.map((c) => (
                  <button
                    key={c}
                    onClick={() => setCompany(c)}
                    className="rounded border border-border bg-muted/40 px-2 py-0.5 text-xs text-muted-foreground hover:text-foreground"
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                Sector
              </label>
              <select
                value={sector}
                onChange={(e) => setSector(e.target.value)}
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary"
              >
                {SECTORS.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end">
            <Button
              onClick={() => setStep("commodities")}
              disabled={!company.trim()}
            >
              Next: what you source
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Step 2: Commodities */}
      {step === "commodities" && (
        <div className="flex flex-col gap-6 rounded-xl border border-border bg-card p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-md bg-primary/10 text-primary">
              <Wheat className="h-5 w-5" />
            </span>
            <div>
              <div className="font-semibold">What does {company} source?</div>
              <div className="text-xs text-muted-foreground">
                Select all commodities in your supply chain
              </div>
            </div>
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            {Object.keys(COMMODITY_BASINS).map((c) => {
              const checked = selected.has(c)
              const basinsForThis = (COMMODITY_BASINS[c] ?? [])
                .map((id) => BASINS.find((b) => b.id === id))
                .filter(Boolean)
              const worstStatus = basinsForThis.some((b) => b!.status === "red")
                ? "red"
                : basinsForThis.some((b) => b!.status === "amber")
                  ? "amber"
                  : "green"

              return (
                <button
                  key={c}
                  onClick={() => toggle(c)}
                  className={`flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5 text-left text-sm transition-colors ${
                    checked
                      ? "border-primary bg-primary/5 text-foreground"
                      : "border-border bg-muted/30 text-muted-foreground hover:border-primary/40 hover:text-foreground"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {checked && <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />}
                    {!checked && <span className="h-4 w-4 shrink-0 rounded-full border border-border" />}
                    <span>{c}</span>
                  </div>
                  <RagPill status={worstStatus} size="sm" />
                </button>
              )
            })}
          </div>

          <div className="flex items-center justify-between gap-3">
            <Button variant="ghost" size="sm" onClick={() => setStep("company")}>
              <ArrowLeft className="mr-1.5 h-4 w-4" />
              Back
            </Button>
            <Button
              onClick={() => setStep("results")}
              disabled={selected.size === 0}
            >
              See basin intelligence
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Step 3: Results */}
      {step === "results" && (
        <div className="flex flex-col gap-6">
          <div className="rounded-xl border border-border bg-card p-6">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-md bg-primary/10 text-primary">
                <MapPin className="h-5 w-5" />
              </span>
              <div>
                <div className="font-semibold">{company} — Basin exposure summary</div>
                <div className="text-xs text-muted-foreground">
                  {affectedBasins.length} basins identified · {selected.size} commodity categories ·{" "}
                  {redCount > 0 && (
                    <span className="text-[var(--rag-red)] font-medium">
                      {redCount} critical
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-3 gap-3">
              <div className="rounded-lg border border-border bg-muted/30 p-3 text-center">
                <div className="text-2xl font-semibold tabular-nums">{affectedBasins.length}</div>
                <div className="mt-0.5 text-[10px] uppercase tracking-wider text-muted-foreground">Basins exposed</div>
              </div>
              <div className="rounded-lg border border-[var(--rag-red)]/30 bg-[var(--rag-red)]/5 p-3 text-center">
                <div className="text-2xl font-semibold tabular-nums text-[var(--rag-red)]">{redCount}</div>
                <div className="mt-0.5 text-[10px] uppercase tracking-wider text-muted-foreground">Critical (Red)</div>
              </div>
              <div className="rounded-lg border border-border bg-muted/30 p-3 text-center">
                <div className="text-2xl font-semibold tabular-nums">${totalExposure}M</div>
                <div className="mt-0.5 text-[10px] uppercase tracking-wider text-muted-foreground">Est. exposure</div>
              </div>
            </div>
          </div>

          {/* Basin cards */}
          <div className="flex flex-col gap-4">
            {affectedBasins.map((b) => {
              const relevantCommodities = [...selected].filter((c) =>
                (COMMODITY_BASINS[c] ?? []).includes(b.id),
              )
              return (
                <div key={b.id} className="rounded-xl border border-border bg-card p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="font-semibold">{b.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {b.region} · via: {relevantCommodities.join(", ")}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <RagPill status={b.status} />
                      <span className="font-mono text-lg font-semibold tabular-nums">{b.score}</span>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-2">
                    {b.subIndices.slice(0, 3).map((si) => (
                      <div key={si.key} className="text-center">
                        <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
                          {si.label.split(" ")[0]}
                        </div>
                        <div
                          className={`text-lg font-semibold tabular-nums ${
                            si.score >= 70
                              ? "text-[var(--rag-green)]"
                              : si.score >= 45
                                ? "text-[var(--rag-amber)]"
                                : "text-[var(--rag-red)]"
                          }`}
                        >
                          {si.score}
                        </div>
                        <div className="text-[10px] text-muted-foreground">
                          {si.trend > 0 ? "+" : ""}{si.trend}
                        </div>
                      </div>
                    ))}
                  </div>

                  {b.signals[0] && (
                    <div className="mt-3 rounded-md bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
                      {b.signals[0].summary}
                    </div>
                  )}

                  <div className="mt-3 flex items-center justify-between">
                    <div className="flex flex-wrap gap-1">
                      {b.assets[0]?.frameworks.slice(0, 3).map((f) => (
                        <span
                          key={f}
                          className="rounded border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-primary"
                        >
                          {f}
                        </span>
                      ))}
                    </div>
                    <Button size="sm" variant="outline" asChild>
                      <Link href={`/basin/${b.id}`}>
                        Full report
                        <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                      </Link>
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>

          <div className="flex items-center justify-between gap-3">
            <Button variant="ghost" size="sm" onClick={() => setStep("commodities")}>
              <ArrowLeft className="mr-1.5 h-4 w-4" />
              Edit commodities
            </Button>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" asChild>
                <Link href="/portfolio">Open full portfolio</Link>
              </Button>
              <Button size="sm" asChild>
                <Link href="/portfolio">
                  View selected basins
                  <ArrowRight className="ml-1.5 h-4 w-4" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
