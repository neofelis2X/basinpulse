import { SiteHeader } from "@/components/site-header"
import { SiteFooter } from "@/components/site-footer"
import { CompanySetup } from "@/components/onboard/company-setup"

export const metadata = {
  title: "Add your supply chain · BasinPulse",
  description: "Map your sourcing regions to basin-level water intelligence.",
}

export default function OnboardPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader backTo={{ href: "/portfolio", label: "Back to portfolio" }} />
      <main className="flex-1">
        <div className="border-b border-border/60 bg-muted/30">
          <div className="mx-auto max-w-7xl px-4 py-8 md:px-6">
            <span className="text-xs font-medium uppercase tracking-[0.2em] text-primary">
              Get started
            </span>
            <h1 className="mt-2 text-balance text-3xl font-semibold tracking-tight md:text-4xl">
              Map your sourcing regions
            </h1>
            <p className="mt-2 max-w-2xl text-pretty text-sm text-muted-foreground">
              Tell us what you source and where. BasinPulse maps your supply chain to the
              river basins behind your products and returns basin-level water-risk intelligence
              — ready for CSRD, SBTN, and TNFD disclosure.
            </p>
          </div>
        </div>
        <div className="mx-auto max-w-4xl px-4 py-10 md:px-6 md:py-12">
          <CompanySetup />
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
