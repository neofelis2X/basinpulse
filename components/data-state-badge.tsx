import type { SourceState, SourceStateStatus } from "@/lib/live-score"

const STATUS_LABEL: Record<SourceStateStatus, string> = {
  live: "Live",
  demo: "Baseline",
  placeholder: "Placeholder",
  static: "Static",
  not_configured: "Not configured",
  partial: "Partial",
  error: "Error",
}

const STATUS_CLASS: Record<SourceStateStatus, string> = {
  live: "border-[var(--rag-green)]/30 bg-[var(--rag-green)]/10 text-[var(--rag-green)]",
  demo: "border-border bg-muted text-muted-foreground",
  placeholder: "border-[var(--rag-amber)]/30 bg-[var(--rag-amber)]/10 text-[var(--rag-amber)]",
  static: "border-border bg-muted text-muted-foreground",
  not_configured: "border-border bg-muted text-muted-foreground",
  partial: "border-[var(--rag-amber)]/30 bg-[var(--rag-amber)]/10 text-[var(--rag-amber)]",
  error: "border-[var(--rag-red)]/30 bg-[var(--rag-red)]/10 text-[var(--rag-red)]",
}

export function DataStateBadge({
  state,
  label,
}: {
  state: SourceState | SourceStateStatus
  label?: string
}) {
  const status = typeof state === "string" ? state : state.status
  const title = typeof state === "string" ? undefined : state.detail

  return (
    <span
      title={title}
      className={`inline-flex items-center rounded-full border px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider ${STATUS_CLASS[status]}`}
    >
      {label ?? STATUS_LABEL[status]}
    </span>
  )
}

export function SourceStateList({ states }: { states: Record<string, SourceState> }) {
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-border bg-card p-4">
      <div className="text-sm font-semibold">Data state</div>
      <div className="flex flex-col gap-2">
        {Object.entries(states).map(([key, state]) => (
          <div key={key} className="flex items-start justify-between gap-3">
            <div>
              <div className="text-xs font-medium capitalize">{key.replace(/([A-Z])/g, " $1")}</div>
              <div className="text-xs leading-relaxed text-muted-foreground">{state.detail}</div>
            </div>
            <DataStateBadge state={state} />
          </div>
        ))}
      </div>
    </div>
  )
}
