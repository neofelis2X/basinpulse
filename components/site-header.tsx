import Link from "next/link"
import Image from "next/image"
import { ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import { SiteHeaderMobile } from "@/components/site-header-mobile"

export type NavLink = { href: string; label: string }

export const DEFAULT_NAV_LINKS: NavLink[] = [
  { href: "/#regulations", label: "Compliance" },
  { href: "/#methodology", label: "Methodology" },
  { href: "/#data", label: "Data" },
]

export type SiteHeaderProps = {
  /** Main nav links shown in the desktop nav and mobile sheet. */
  links?: NavLink[]
  /** Whether to render the "Add supply chain" ghost button. Defaults to true. */
  showAddSupplyChain?: boolean
  /** Whether to render the "Open Portfolio" primary button. Defaults to true. */
  showOpenPortfolio?: boolean
  /**
   * When set, the header renders only a back-arrow link in place of the
   * nav and right-side action buttons. The logo/wordmark stays visible.
   */
  backTo?: { href: string; label?: string }
}

export function SiteHeader({
  links = DEFAULT_NAV_LINKS,
  showAddSupplyChain = true,
  showOpenPortfolio = true,
  backTo,
}: SiteHeaderProps = {}) {
  const isBackMode = Boolean(backTo)

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/60 bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-6 px-4 md:px-6">
        <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
          <Image
            src="/logo.svg"
            alt="BasinPulse logo"
            width={30}
            height={30}
            priority
          />
          <span className="text-base">BasinPulse</span>
        </Link>
        <nav aria-label="Primary" className="hidden items-center gap-6 text-sm text-muted-foreground md:flex">
          <Link href="/portfolio" className="hover:text-foreground">
            Portfolio
          </Link>
          <Link href="/projects" className="hover:text-foreground">
            Projects
          </Link>
          <Link href="/#methodology" className="hover:text-foreground">
            Methodology
          </Link>
          <Link href="/#data" className="hover:text-foreground">
            Data
          </Link>
        ) : (
          <>
            <nav
              aria-label="Primary"
              className="hidden items-center gap-6 text-sm text-muted-foreground md:flex"
            >
              {links.map((l) => (
                <Link key={l.href} href={l.href} className="hover:text-foreground">
                  {l.label}
                </Link>
              ))}
            </nav>
            <div className="ml-auto flex min-w-0 items-center gap-2">
              <SiteHeaderMobile
                links={links}
                showAddSupplyChain={showAddSupplyChain}
                showOpenPortfolio={showOpenPortfolio}
              />
              {showAddSupplyChain && (
                <Button variant="ghost" size="sm" asChild className="hidden sm:inline-flex">
                  <Link href="/onboard">Add supply chain</Link>
                </Button>
              )}
              {showOpenPortfolio && (
                <Button size="sm" asChild>
                  <Link href="/portfolio">Open Portfolio</Link>
                </Button>
              )}
            </div>
          </>
        )}
      </div>
    </header>
  )
}
