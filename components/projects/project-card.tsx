import Link from "next/link"
import { ArrowRight, Droplets, Leaf, TreePine, Waves, Sprout, ShieldCheck } from "lucide-react"
import type { StewardshipProject, ProjectCategory, ProjectStatus } from "@/lib/basins"

const CATEGORY_ICON: Record<ProjectCategory, React.ElementType> = {
  "wetland-restoration": Waves,
  "riparian-buffer": Leaf,
  "irrigation-efficiency": Droplets,
  "floodplain-reconnection": Waves,
  "reforestation": TreePine,
  "pollution-control": ShieldCheck,
}

const CATEGORY_LABEL: Record<ProjectCategory, string> = {
  "wetland-restoration": "Wetland restoration",
  "riparian-buffer": "Riparian buffer",
  "irrigation-efficiency": "Irrigation efficiency",
  "floodplain-reconnection": "Floodplain reconnection",
  "reforestation": "Reforestation",
  "pollution-control": "Pollution control",
}

const STATUS_STYLE: Record<ProjectStatus, string> = {
  active: "bg-[var(--rag-green)]/10 text-[var(--rag-green)] ring-[var(--rag-green)]/20",
  completed: "bg-primary/10 text-primary ring-primary/20",
  planned: "bg-muted text-muted-foreground ring-border",
}

const STATUS_LABEL: Record<ProjectStatus, string> = {
  active: "Active",
  completed: "Completed",
  planned: "Planned",
}

export function ProjectCard({ project, compact = false }: { project: StewardshipProject; compact?: boolean }) {
  const Icon = CATEGORY_ICON[project.category]
  const overall = project.healthDelta.overall

  return (
    <Link href={`/projects/${project.id}`} className="group block">
      <article className="flex h-full flex-col gap-3 rounded-xl border border-border bg-card p-4 transition-all hover:border-primary/40 hover:shadow-md">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Icon className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
                {CATEGORY_LABEL[project.category]}
              </div>
              <div className="mt-0.5 font-semibold leading-snug tracking-tight group-hover:text-primary line-clamp-2">
                {project.name}
              </div>
            </div>
          </div>
          <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium ring-1 ring-inset ${STATUS_STYLE[project.status]}`}>
            {STATUS_LABEL[project.status]}
          </span>
        </div>

        <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
          <Sprout className="h-3 w-3 shrink-0" />
          <span className="truncate font-mono">{project.subBasinName}</span>
          <span className="text-border">·</span>
          <span className="truncate">{project.partner.split(" / ")[0]}</span>
        </div>

        {!compact && (
          <p className="text-xs leading-relaxed text-muted-foreground line-clamp-2">
            {project.description}
          </p>
        )}

        <div className="mt-auto border-t border-border/70 pt-3">
          <div className="mb-1.5 text-[10px] uppercase tracking-wider text-muted-foreground">
            Health impact
          </div>
          <HealthImpactMini delta={project.healthDelta} />
        </div>

        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>{project.budget} · {project.areaHa.toLocaleString()} ha</span>
          <span className="inline-flex items-center gap-1 font-medium text-foreground transition-transform group-hover:translate-x-0.5">
            View
            <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </div>
      </article>
    </Link>
  )
}

function HealthImpactMini({ delta }: { delta: StewardshipProject["healthDelta"] }) {
  const dims: Array<{ key: keyof typeof delta; label: string }> = [
    { key: "quantity", label: "Qty" },
    { key: "quality", label: "Qlt" },
    { key: "habitat", label: "Hab" },
  ]
  return (
    <div className="flex gap-2">
      {dims.map(({ key, label }) => {
        const val = delta[key] as number
        return (
          <div key={key} className="flex-1 text-center">
            <div className="text-[9px] uppercase tracking-wider text-muted-foreground mb-0.5">{label}</div>
            {val > 0 ? (
              <div className="text-[11px] font-semibold text-[var(--rag-green)]">+{val}</div>
            ) : (
              <div className="text-[11px] text-muted-foreground/50">—</div>
            )}
          </div>
        )
      })}
      <div className="flex-1 border-l border-border/60 pl-2 text-center">
        <div className="text-[9px] uppercase tracking-wider text-muted-foreground mb-0.5">Overall</div>
        {delta.overall > 0 ? (
          <div className="text-[11px] font-semibold text-[var(--rag-green)]">+{delta.overall}</div>
        ) : (
          <div className="text-[11px] text-muted-foreground/50">—</div>
        )}
      </div>
    </div>
  )
}
