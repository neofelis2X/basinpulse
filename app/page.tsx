import { SiteHeader } from "@/components/site-header"
import { SiteFooter } from "@/components/site-footer"
import { Hero } from "@/components/landing/hero"
import { TrustBand } from "@/components/landing/trust-band"
import { ValueProps } from "@/components/landing/value-props"
import { Regulations } from "@/components/landing/regulations"
import { Methodology } from "@/components/landing/methodology"
import { EUSpace } from "@/components/landing/eu-space"
import { DataSources } from "@/components/landing/data-sources"
import { KpiStrip } from "@/components/landing/kpi-strip"
import { Cta } from "@/components/landing/cta"

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader showAddSupplyChain={false} />
      <main className="flex-1">
        <Hero />
        <TrustBand />
        <KpiStrip />
        <ValueProps />
        <Regulations />
        <Methodology />
        <EUSpace />
        <DataSources />
        <Cta />
      </main>
      <SiteFooter />
    </div>
  )
}
