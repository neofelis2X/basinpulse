import Link from "next/link"
import { CassiniBadge } from "../shared/cassini-badge"

const ASKS = [
  {
    title: "Validation",
    body: "Connect us with EEA, WFD national authorities, and CSRD auditors to pilot the scoring methodology on live reporting cycles.",
  },
  {
    title: "Scale",
    body: "CASSINI prize to extend coverage from 2 basins to all 1,800+ HydroBASIN-level-6 catchments in Europe — starting with 8 UNESCO-threatened sites.",
  },
  {
    title: "Deployment",
    body: "Pilot with 3 CSRD-obligated corporates exposed to Doñana or Rhine for the FY2025 reporting window.",
  },
]

export function Slide08Cta() {
  return (
    <div className="relative flex h-full flex-col items-center justify-center gap-8 overflow-hidden px-16 text-center">
      <div className="pointer-events-none absolute inset-0 bg-[oklch(0.09_0.018_252)]" />
      <div className="pointer-events-none absolute inset-0 bp-radial opacity-60" />
      <div className="pointer-events-none absolute inset-0 bp-grid opacity-20" />

      <div className="relative z-10 flex flex-col items-center gap-8 w-full max-w-5xl">
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
          <CassiniBadge />
        </div>

        <div className="animate-in fade-in slide-in-from-bottom-6 duration-700 delay-100">
          <span className="text-[11px] font-semibold uppercase tracking-[0.25em] text-primary">
            CASSINI Jury · Space for Water
          </span>
          <h2 className="mt-3 text-5xl font-semibold tracking-tight leading-tight text-balance">
            Help us make Europe's water crisis visible from space — at scale.
          </h2>
          <p className="mt-4 text-base leading-relaxed text-muted-foreground max-w-3xl mx-auto">
            BasinPulse is a production-ready MVP. Two live basins. Real Copernicus data. Audit-grade scoring. We're asking the jury for the runway to deploy across all 1,800+ European catchments — starting with the UNESCO-threatened sites.
          </p>
        </div>

        {/* Ask tiles */}
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-200 grid grid-cols-3 gap-4 w-full text-left">
          {ASKS.map((a) => (
            <div key={a.title} className="rounded-xl border border-primary/20 bg-primary/6 p-5">
              <div className="text-sm font-semibold text-primary mb-2">{a.title}</div>
              <p className="text-xs leading-relaxed text-muted-foreground">{a.body}</p>
            </div>
          ))}
        </div>

        {/* Live links */}
        <div className="animate-in fade-in duration-700 delay-400 flex items-center gap-4">
          <Link
            href="/basin/donana"
            onClick={(e) => e.stopPropagation()}
            className="flex items-center gap-2 rounded-lg border border-[var(--rag-red)]/40 bg-[var(--rag-red)]/10 px-4 py-2 font-mono text-sm transition hover:bg-[var(--rag-red)]/20"
          >
            <span className="h-2 w-2 rounded-full bg-[var(--rag-red)]" />
            basin/donana → BHS 38
          </Link>
          <Link
            href="/basin/rhine"
            onClick={(e) => e.stopPropagation()}
            className="flex items-center gap-2 rounded-lg border border-[var(--rag-amber)]/40 bg-[var(--rag-amber)]/10 px-4 py-2 font-mono text-sm transition hover:bg-[var(--rag-amber)]/20"
          >
            <span className="h-2 w-2 rounded-full bg-[var(--rag-amber)]" />
            basin/rhine → BHS 71
          </Link>
        </div>

        <div className="animate-in fade-in duration-700 delay-500 text-center text-xs text-muted-foreground/50">
          Built on: Copernicus Sentinel-1 · Sentinel-2 · ERA5 · Galileo/EGNOS · HydroBASINS
        </div>
      </div>
    </div>
  )
}
