import { CassiniBadge } from "../shared/cassini-badge"
import { EuLogoStrip } from "../shared/eu-logo-strip"
import { ScoreRing } from "../shared/score-ring"

export function Slide01Title() {
  return (
    <div className="relative flex h-full flex-col items-center justify-center gap-8 overflow-hidden px-8 text-center bp-grid bp-radial">
      {/* Glow backdrop */}
      <div className="pointer-events-none absolute inset-0 bg-[oklch(0.09_0.018_252)]" />
      <div className="pointer-events-none absolute inset-0 bp-radial opacity-70" />
      <div className="pointer-events-none absolute inset-0 bp-grid opacity-30" />

      <div className="relative z-10 flex flex-col items-center gap-6">
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
          <CassiniBadge />
        </div>

        <div className="animate-in fade-in slide-in-from-bottom-6 duration-700 delay-100">
          <h1 className="text-7xl font-semibold tracking-tight text-foreground md:text-8xl">
            BasinPulse
          </h1>
          <p className="mt-3 text-xl text-muted-foreground md:text-2xl">
            Satellite-verified water intelligence for the enterprise.
          </p>
        </div>

        <div className="animate-in fade-in duration-700 delay-200">
          <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-medium uppercase tracking-[0.2em] text-primary/80">
            {["Copernicus", "Galileo", "CSRD", "CSDDD", "SBTN", "TNFD"].map((t, i) => (
              <span key={t} className="flex items-center gap-2">
                {i > 0 && <span className="text-border">·</span>}
                {t}
              </span>
            ))}
          </div>
        </div>

        {/* Score rings */}
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-300 flex items-end gap-12 mt-4">
          <div className="flex flex-col items-center gap-2">
            <div className="w-28">
              <ScoreRing score={38} status="red" label="Doñana" size="lg" />
            </div>
            <span className="text-xs text-muted-foreground">Southern Spain · Critical</span>
          </div>
          <div className="mb-6 text-center">
            <div className="text-3xl font-light text-border">vs</div>
          </div>
          <div className="flex flex-col items-center gap-2">
            <div className="w-28">
              <ScoreRing score={71} status="amber" label="Rhine" size="lg" />
            </div>
            <span className="text-xs text-muted-foreground">Western Europe · At risk</span>
          </div>
        </div>
      </div>

      <div className="animate-in fade-in duration-700 delay-500 relative z-10">
        <EuLogoStrip />
      </div>

      <div className="absolute bottom-16 left-1/2 -translate-x-1/2 text-xs text-muted-foreground/50">
        Press <kbd className="rounded border border-border/50 px-1 py-0.5 font-mono text-[10px]">→</kbd> to advance
      </div>
    </div>
  )
}
