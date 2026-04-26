import Link from "next/link"
import { ArrowRight, ShieldCheck, Satellite } from "lucide-react"
import { Button } from "@/components/ui/button"
import { SatelliteImage } from "@/components/satellite-image"
import { RagPill } from "@/components/rag-pill"

export function Hero() {
  return (
    <section className="relative overflow-hidden border-b border-border/60">
      <div aria-hidden="true" className="absolute inset-0 bp-grid opacity-[0.35]" />
      <div aria-hidden="true" className="absolute inset-0 bp-radial" />
      <div className="relative mx-auto flex max-w-7xl flex-col gap-12 px-4 py-20 md:px-6 md:py-28 lg:py-32">
        <div className="flex flex-col gap-6 md:max-w-3xl">
          <div className="inline-flex w-fit items-center gap-2 rounded-full border border-border/80 bg-background/60 px-3 py-1 text-xs text-muted-foreground backdrop-blur">
            <Satellite className="h-3.5 w-3.5 text-primary" />
            Built on Copernicus Sentinel-1, Sentinel-2 &amp; Sentinel-3 open data
          </div>
          <h1 className="text-balance text-4xl font-semibold leading-[1.05] tracking-tight md:text-6xl lg:text-7xl">
            Pixel-verified river basin intelligence for the enterprise.
          </h1>
          <p className="max-w-2xl text-pretty text-lg leading-relaxed text-muted-foreground md:text-xl">
            BasinPulse turns 10-metre Sentinel imagery into independent Basin Health Scores you can put in
            a CSRD report, a CSDDD due-diligence file, or a board pack &mdash; with audit-grade traceability
            from pixel to portfolio.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button size="lg" asChild>
              <Link href="/portfolio">
                Open the live portfolio
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link href="#methodology">See the methodology</Link>
            </Button>
            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <ShieldCheck className="h-3.5 w-3.5 text-[var(--rag-green)]" />
              Regulator-aligned: CSRD &middot; CSDDD &middot; SBTN &middot; TNFD
            </span>
          </div>
        </div>

        {/* Live preview card */}
        <div className="relative">
          <div className="overflow-hidden rounded-xl border border-border bg-card shadow-2xl shadow-primary/5">
            <div className="flex items-center justify-between border-b border-border/70 bg-muted/40 px-4 py-2.5">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span className="font-mono text-foreground">basin/donana</span>
                <span className="text-border">/</span>
                <span>last 90 days</span>
                <span className="text-border">/</span>
                <span>NDWI</span>
              </div>
              <div className="hidden items-center gap-2 sm:flex">
                <RagPill status="red" size="sm" />
                <span className="font-mono text-xs text-muted-foreground">BHS&nbsp;38</span>
              </div>
            </div>
            <SatelliteImage
              basinId="donana"
              layer="true"
              width={1400}
              height={620}
              cloudCover={25}
              errorMode="neutral"
              alt="Sentinel-2 true color imagery of the Doñana / Huelva Basin"
              aspectClassName="aspect-[16/7]"
              className="rounded-none border-0"
            />
            <div className="grid grid-cols-3 divide-x divide-border border-t border-border/70 text-sm">
              <Stat label="Quantity" value="29" delta="-10" status="red" />
              <Stat label="Quality" value="44" delta="-5" status="red" />
              <Stat label="Habitat" value="42" delta="-8" status="red" />
            </div>
          </div>
          <div className="pointer-events-none absolute -bottom-6 -right-6 hidden rounded-lg border border-border bg-card p-3 shadow-lg md:block">
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
              Source
            </div>
            <div className="mt-1 font-mono text-xs">
              Sentinel-2 L2A &middot; CDSE
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function Stat({
  label,
  value,
  delta,
  status,
}: {
  label: string
  value: string
  delta: string
  status: "green" | "amber" | "red"
}) {
  const color =
    status === "green"
      ? "text-[var(--rag-green)]"
      : status === "amber"
        ? "text-[var(--rag-amber)]"
        : "text-[var(--rag-red)]"
  return (
    <div className="flex flex-col gap-1 px-4 py-3">
      <span className="text-[11px] uppercase tracking-wider text-muted-foreground">{label}</span>
      <div className="flex items-baseline gap-2">
        <span className="text-2xl font-semibold tracking-tight">{value}</span>
        <span className={`text-xs font-medium ${color}`}>{delta}</span>
      </div>
    </div>
  )
}
