import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"

export function Cta() {
  return (
    <section className="border-b border-border/60">
      <div className="mx-auto max-w-7xl px-4 py-20 md:px-6 md:py-24">
        <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-8 md:p-12">
          <div aria-hidden="true" className="absolute inset-0 bp-radial opacity-60" />
          <div className="relative flex flex-col items-start gap-6 md:flex-row md:items-center md:justify-between">
            <div className="max-w-xl">
              <h2 className="text-balance text-2xl font-semibold tracking-tight md:text-3xl">
                Ready to see your portfolio through a satellite&apos;s eye?
              </h2>
              <p className="mt-3 text-pretty text-sm leading-relaxed text-muted-foreground md:text-base">
                Open the live demo dashboard with the Rhine, Murray-Darling, Colorado, Indus, Mekong and
                Amazon basins pre-loaded. Imagery is fetched in real time from the Copernicus Data Space
                Ecosystem.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button size="lg" asChild>
                <Link href="/portfolio">
                  Open the dashboard
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link href="#methodology">Read the methodology</Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
