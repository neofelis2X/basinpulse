import { Suspense } from "react"
import type { Metadata } from "next"
import Link from "next/link"
import { ChevronLeft, Sprout } from "lucide-react"
import { STEWARDSHIP_PROJECTS, BASINS } from "@/lib/basins"
import type { ProjectCategory, ProjectStatus } from "@/lib/basins"
import { ProjectCard } from "@/components/projects/project-card"
import { ProjectFilters } from "@/components/projects/project-filters"

export const metadata: Metadata = {
  title: "Restoration Projects — BasinPulse",
  description: "Active, completed and planned stewardship projects across European river basins.",
}

interface PageProps {
  searchParams: Promise<{ basin?: string; category?: string; status?: string }>
}

export default async function ProjectsPage({ searchParams }: PageProps) {
  const { basin, category, status } = await searchParams

  const filtered = STEWARDSHIP_PROJECTS.filter((p) => {
    if (basin && basin !== "all" && p.basinId !== basin) return false
    if (category && category !== "all" && p.category !== (category as ProjectCategory)) return false
    if (status && status !== "all" && p.status !== (status as ProjectStatus)) return false
    return true
  })

  const counts = {
    active: STEWARDSHIP_PROJECTS.filter((p) => p.status === "active").length,
    completed: STEWARDSHIP_PROJECTS.filter((p) => p.status === "completed").length,
    planned: STEWARDSHIP_PROJECTS.filter((p) => p.status === "planned").length,
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Breadcrumb */}
      <div className="mb-6">
        <Link
          href="/portfolio"
          className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="h-3 w-3" />
          Portfolio
        </Link>
      </div>

      {/* Header */}
      <div className="mb-8 flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Sprout className="h-5 w-5 text-primary" />
            <h1 className="text-2xl font-semibold tracking-tight">Restoration Projects</h1>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Stewardship initiatives across {BASINS.length} monitored basins · {STEWARDSHIP_PROJECTS.length} total projects
          </p>
        </div>
        {/* Summary counts */}
        <div className="hidden shrink-0 items-center gap-4 sm:flex">
          <Stat label="Active" value={counts.active} color="text-[var(--rag-green)]" />
          <Stat label="Completed" value={counts.completed} color="text-primary" />
          <Stat label="Planned" value={counts.planned} color="text-muted-foreground" />
        </div>
      </div>

      {/* Filters */}
      <div className="mb-6">
        <Suspense>
          <ProjectFilters />
        </Suspense>
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-16 text-center text-muted-foreground">
          <Sprout className="h-8 w-8 opacity-30" />
          <p className="text-sm">No projects match the selected filters.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      )}

      {/* Basin breakdown */}
      {!basin || basin === "all" ? (
        <section className="mt-12">
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-muted-foreground">By basin</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {BASINS.map((b) => {
              const n = STEWARDSHIP_PROJECTS.filter((p) => p.basinId === b.id).length
              const active = STEWARDSHIP_PROJECTS.filter((p) => p.basinId === b.id && p.status === "active").length
              return (
                <Link
                  key={b.id}
                  href={`/projects?basin=${b.id}`}
                  className="rounded-xl border border-border bg-card px-4 py-3 text-sm hover:border-primary/40 hover:bg-muted/40 transition-colors"
                >
                  <div className="font-medium">{b.name}</div>
                  <div className="mt-1 text-xs text-muted-foreground">
                    {n} projects · {active} active
                  </div>
                </Link>
              )
            })}
          </div>
        </section>
      ) : null}
    </main>
  )
}

function Stat({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="text-center">
      <div className={`text-xl font-semibold tabular-nums ${color}`}>{value}</div>
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
    </div>
  )
}
