import Link from "next/link"
import Image from "next/image"
import { Activity } from "lucide-react"

/** Fixed for stable SSR/CSR; update periodically. */
const COPYRIGHT_YEAR = 2026

export function SiteFooter() {
  return (
    <footer className="border-t border-border/60 bg-background">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 md:grid-cols-4 md:px-6">
        <div className="md:col-span-2">
          <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
            <Image
              src="/logo.svg"        // file in /public
              alt="BasinPulse logo"
              width={64}
              height={64}
              priority
            />
            <span className="text-xl">BasinPulse</span>
          </Link>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
            Independent, pixel-verified river basin intelligence built on Copernicus open data.
            Designed for CSRD, CSDDD, SBTN and TNFD water disclosures.
          </p>
        </div>
        <div>
          <div className="text-sm font-medium">Product</div>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            <li><Link href="/portfolio" className="hover:text-foreground">Portfolio</Link></li>
            <li><Link href="/#regulations" className="hover:text-foreground">Compliance</Link></li>
            <li><Link href="/#methodology" className="hover:text-foreground">Methodology</Link></li>
            <li><Link href="/#data" className="hover:text-foreground">Data Sources</Link></li>
          </ul>
        </div>
        <div>
          <div className="text-sm font-medium">Compliance</div>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            <li>CSRD &middot; ESRS E3</li>
            <li>CSDDD &middot; due diligence</li>
            <li>SBTN &middot; freshwater targets</li>
            <li>TNFD &middot; LEAP approach</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border/60 py-6">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 text-xs text-muted-foreground md:flex-row md:items-center md:justify-between md:px-6">
          <p>
            Contains modified Copernicus Sentinel data {COPYRIGHT_YEAR}, processed by BasinPulse.
          </p>
          <p>&copy; {COPYRIGHT_YEAR} BasinPulse. All rights reserved.</p>
        </div>
      </div>
    </footer>
  )
}
