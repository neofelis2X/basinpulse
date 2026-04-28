import { notFound } from "next/navigation"
import Link from "next/link"
import { ChevronRight, MapPin, Calendar, Users, Leaf, BarChart3 } from "lucide-react"
import { SiteHeader } from "@/components/site-header"
import { SiteFooter } from "@/components/site-footer"
import { STEWARDSHIP_PROJECTS, getProject, getBasin } from "@/lib/basins"
import { HealthDeltaPanel } from "@/components/projects/health-delta-panel"
import { SubBasinMapClient } from "@/components/projects/sub-basin-map-client"

export function generateStaticParams() {
  return STEWARDSHIP_PROJECTS.map((p) => ({ id: p.id }))
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const p = getProject(id)
  if (!p) return { title: "Project · BasinPulse" }
  return {
    title: `${p.name} · BasinPulse`,
    description: p.description,
  }
}

const CATEGORY_LABEL: Record<string, string> = {
  "wetland-restoration": "Wetland restoration",
  "riparian-buffer": "Riparian buffer",
  "irrigation-efficiency": "Irrigation efficiency",
  "floodplain-reconnection": "Floodplain reconnection",
  "reforestation": "Reforestation",
  "pollution-control": "Pollution control",
}

const STATUS_STYLE: Record<string, string> = {
  active: "bg-[var(--rag-green)]/10 text-[var(--rag-green)] ring-[var(--rag-green)]/20",
  completed: "bg-primary/10 text-primary ring-primary/20",
  planned: "bg-muted text-muted-foreground ring-border",
}

const STATUS_LABEL: Record<string, string> = {
  active: "Active",
  completed: "Completed",
  planned: "Planned",
}

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const project = getProject(id)
  if (!project) notFound()
  const basin = getBasin(project.basinId)!

  const dateRange = project.endDate
    ? `${fmtDate(project.startDate)} – ${fmtDate(project.endDate)}`
    : `${fmtDate(project.startDate)} – ongoing`

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">
        {/* Header band */}
        <div className="border-b border-border/60 bg-muted/30">
          <div className="mx-auto max-w-7xl px-4 py-6 md:px-6 md:py-8">
            <nav className="mb-4 flex items-center gap-1 text-xs text-muted-foreground">
              <Link href="/portfolio" className="hover:text-foreground">Portfolio</Link>
              <ChevronRight className="h-3 w-3" />
              <Link href="/projects" className="hover:text-foreground">Projects</Link>
              <ChevronRight className="h-3 w-3" />
              <Link href={`/basin/${basin.id}`} className="hover:text-foreground">{basin.name}</Link>
              <ChevronRight className="h-3 w-3" />
              <span className="text-foreground line-clamp-1">{project.name}</span>
            </nav>

            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-muted-foreground">
                    {CATEGORY_LABEL[project.category]}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ring-1 ring-inset ${STATUS_STYLE[project.status]}`}
                  >
                    {STATUS_LABEL[project.status]}
                  </span>
                </div>
                <h1 className="mt-1 text-2xl font-semibold tracking-tight">{project.name}</h1>
                <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{project.description}</p>
              </div>
              <Link
                href={`/basin/${basin.id}`}
                className="shrink-0 rounded-lg border border-border bg-card px-4 py-2 text-sm font-medium hover:border-primary/40 transition-colors"
              >
                View {basin.name} →
              </Link>
            </div>

            {/* Meta row */}
            <div className="mt-4 flex flex-wrap gap-4 text-xs text-muted-foreground">
              <MetaItem icon={MapPin} label={`${project.subBasinName} · HydroBASINS L8: ${project.subBasinHybCode}`} />
              <MetaItem icon={Calendar} label={dateRange} />
              <MetaItem icon={Users} label={`${project.operator} / ${project.partner}`} />
              <MetaItem icon={Leaf} label={`${project.areaHa.toLocaleString()} ha · ${project.budget}`} />
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="mx-auto max-w-7xl px-4 py-8 md:px-6">
          <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
            {/* Left col */}
            <div className="flex flex-col gap-8">
              {/* Sub-basin map */}
              <section>
                <SectionHeader icon={MapPin} title="Sub-basin location" subtitle="HydroBASINS Level 8 polygon" />
                <div className="mt-4 h-72 overflow-hidden rounded-xl border border-border">
                  <SubBasinMapClient
                    hybCode={project.subBasinHybCode}
                    center={project.center}
                    subBasinName={project.subBasinName}
                  />
                </div>
                <p className="mt-2 text-[10px] text-muted-foreground">
                  Sub-basin boundary: HydroBASINS Level 8 (HYBAS_ID {project.subBasinHybCode}) ·
                  Polygon is approximate for demo purposes
                </p>
              </section>

              {/* Health impact */}
              <section>
                <SectionHeader icon={BarChart3} title="Basin Health Impact" subtitle="Before vs. projected after project contribution" />
                <div className="mt-4 rounded-xl border border-border bg-card p-5">
                  <HealthDeltaPanel project={project} />
                </div>
              </section>
            </div>

            {/* Right col — delivery card */}
            <div className="flex flex-col gap-4">
              <section className="rounded-xl border border-border bg-card p-5">
                <h3 className="mb-4 text-sm font-semibold">Delivery metrics</h3>
                <dl className="flex flex-col gap-3 text-sm">
                  <Row label="Budget" value={project.budget} />
                  <Row label="Area" value={`${project.areaHa.toLocaleString()} ha`} />
                  <Row label="Timeline" value={dateRange} />
                  <Row label="Status" value={STATUS_LABEL[project.status]} />
                  <div className="pt-2 border-t border-border/60">
                    <dt className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">Delivered</dt>
                    <dd className="text-xs leading-relaxed text-foreground">{project.deliveredMetric}</dd>
                  </div>
                </dl>
              </section>

              <section className="rounded-xl border border-border bg-card p-5">
                <h3 className="mb-3 text-sm font-semibold">Partners</h3>
                <div className="flex flex-col gap-2 text-xs text-muted-foreground">
                  <div>
                    <div className="text-[10px] uppercase tracking-wider mb-0.5">Operator</div>
                    <div className="text-foreground">{project.operator}</div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase tracking-wider mb-0.5">Partner</div>
                    <div className="text-foreground">{project.partner}</div>
                  </div>
                </div>
              </section>

              <section className="rounded-xl border border-border bg-card p-5">
                <h3 className="mb-3 text-sm font-semibold">Basin context</h3>
                <Link
                  href={`/basin/${basin.id}`}
                  className="block rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs hover:border-primary/40 transition-colors"
                >
                  <div className="font-medium">{basin.name}</div>
                  <div className="mt-0.5 text-muted-foreground">
                    BHS {basin.score} · {basin.assetCount} assets · {basin.populationM}M people
                  </div>
                </Link>
                <Link
                  href={`/projects?basin=${basin.id}`}
                  className="mt-2 block text-xs text-primary hover:underline"
                >
                  View all projects in {basin.name} →
                </Link>
              </section>
            </div>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}

function MetaItem({ icon: Icon, label }: { icon: React.ElementType; label: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <Icon className="h-3.5 w-3.5 shrink-0" />
      <span className="line-clamp-1">{label}</span>
    </div>
  )
}

function SectionHeader({ icon: Icon, title, subtitle }: { icon: React.ElementType; title: string; subtitle: string }) {
  return (
    <div className="flex items-center gap-2">
      <Icon className="h-4 w-4 text-primary" />
      <div>
        <div className="text-sm font-semibold">{title}</div>
        <div className="text-[10px] text-muted-foreground">{subtitle}</div>
      </div>
    </div>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  )
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", { month: "short", year: "numeric" })
}
