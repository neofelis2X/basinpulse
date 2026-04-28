"use client"

import { useState } from "react"
import Link from "next/link"
import { Menu } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { cn } from "@/lib/utils"
import type { NavLink } from "@/components/site-header"

const DEFAULT_LINKS: NavLink[] = [
  { href: "/#regulations", label: "Compliance" },
const LINKS = [
  { href: "/portfolio", label: "Portfolio" },
  { href: "/#methodology", label: "Methodology" },
  { href: "/#data", label: "Data" },
]

export type SiteHeaderMobileProps = {
  links?: NavLink[]
  showAddSupplyChain?: boolean
  showOpenPortfolio?: boolean
}

export function SiteHeaderMobile({
  links = DEFAULT_LINKS,
  showAddSupplyChain = true,
  showOpenPortfolio = true,
}: SiteHeaderMobileProps = {}) {
  const [open, setOpen] = useState(false)

  return (
    <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className={cn("h-11 w-11 shrink-0 md:hidden")}
            aria-label="Open menu"
            aria-expanded={open}
            aria-controls="site-nav-mobile"
          >
            <Menu className="h-5 w-5" aria-hidden />
          </Button>
        </SheetTrigger>
        <SheetContent side="right" id="site-nav-mobile" className="w-[min(100vw-1rem,20rem)] sm:max-w-sm">
          <SheetHeader>
            <SheetTitle className="text-left">Menu</SheetTitle>
          </SheetHeader>
          <nav aria-label="Primary mobile" className="flex flex-col gap-1 px-4 pb-6">
            {links.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-md px-3 py-3 text-base font-medium text-foreground hover:bg-muted"
                onClick={() => setOpen(false)}
              >
                {item.label}
              </Link>
            ))}
            {showAddSupplyChain && (
              <Link
                href="/onboard"
                className="mt-2 rounded-md border border-border px-3 py-3 text-center text-sm font-medium text-foreground hover:bg-muted"
                onClick={() => setOpen(false)}
              >
                Add supply chain
              </Link>
            )}
            {showOpenPortfolio && (
              <Button asChild className="mt-1 w-full">
                <Link href="/portfolio" onClick={() => setOpen(false)}>
                  Open Portfolio
                </Link>
              </Button>
            )}
          </nav>
        </SheetContent>
    </Sheet>
  )
}
