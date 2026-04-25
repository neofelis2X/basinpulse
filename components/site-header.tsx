import Link from "next/link"
import { Activity } from "lucide-react"
import { Button } from "@/components/ui/button"

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/60 bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-6 px-4 md:px-6">
        <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
          <span
            aria-hidden="true"
            className="flex h-7 w-7 items-center justify-center rounded-md bg-primary text-primary-foreground"
          >
            <Activity className="h-4 w-4" strokeWidth={2.4} />
          </span>
          <span className="text-base">BasinPulse</span>
        </Link>
        <nav aria-label="Primary" className="hidden items-center gap-6 text-sm text-muted-foreground md:flex">
          <Link href="/portfolio" className="hover:text-foreground">
            Portfolio
          </Link>
          <Link href="/#methodology" className="hover:text-foreground">
            Methodology
          </Link>
          <Link href="/#regulations" className="hover:text-foreground">
            Regulations
          </Link>
          <Link href="/#data" className="hover:text-foreground">
            Data
          </Link>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <Button variant="ghost" size="sm" asChild className="hidden sm:inline-flex">
            <Link href="/portfolio">Sign in</Link>
          </Button>
          <Button size="sm" asChild>
            <Link href="/portfolio">Open dashboard</Link>
          </Button>
        </div>
      </div>
    </header>
  )
}
