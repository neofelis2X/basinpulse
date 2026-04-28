"use client"

import { useCallback } from "react"
import { useRouter, useSearchParams, usePathname } from "next/navigation"
import type { ProjectCategory, ProjectStatus } from "@/lib/basins"
import { BASINS } from "@/lib/basins"

const CATEGORIES: Array<{ value: ProjectCategory | "all"; label: string }> = [
  { value: "all", label: "All types" },
  { value: "wetland-restoration", label: "Wetland restoration" },
  { value: "riparian-buffer", label: "Riparian buffer" },
  { value: "irrigation-efficiency", label: "Irrigation efficiency" },
  { value: "floodplain-reconnection", label: "Floodplain reconnection" },
  { value: "reforestation", label: "Reforestation" },
  { value: "pollution-control", label: "Pollution control" },
]

const STATUSES: Array<{ value: ProjectStatus | "all"; label: string }> = [
  { value: "all", label: "All statuses" },
  { value: "active", label: "Active" },
  { value: "completed", label: "Completed" },
  { value: "planned", label: "Planned" },
]

export function ProjectFilters() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const basin = searchParams.get("basin") ?? "all"
  const category = searchParams.get("category") ?? "all"
  const status = searchParams.get("status") ?? "all"

  const update = useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString())
      if (value === "all") {
        params.delete(key)
      } else {
        params.set(key, value)
      }
      router.replace(`${pathname}?${params.toString()}`, { scroll: false })
    },
    [router, pathname, searchParams],
  )

  return (
    <div className="flex flex-wrap gap-2">
      {/* Basin filter */}
      <select
        value={basin}
        onChange={(e) => update("basin", e.target.value)}
        className="rounded-lg border border-border bg-card px-3 py-1.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
      >
        <option value="all">All basins</option>
        {BASINS.map((b) => (
          <option key={b.id} value={b.id}>
            {b.name}
          </option>
        ))}
      </select>

      {/* Category filter */}
      <select
        value={category}
        onChange={(e) => update("category", e.target.value)}
        className="rounded-lg border border-border bg-card px-3 py-1.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
      >
        {CATEGORIES.map((c) => (
          <option key={c.value} value={c.value}>
            {c.label}
          </option>
        ))}
      </select>

      {/* Status filter */}
      <div className="flex gap-1">
        {STATUSES.map((s) => (
          <button
            key={s.value}
            onClick={() => update("status", s.value)}
            className={
              "rounded-full px-3 py-1 text-[11px] font-medium transition-colors " +
              (status === s.value
                ? "bg-primary text-primary-foreground"
                : "border border-border bg-card text-muted-foreground hover:text-foreground")
            }
          >
            {s.label}
          </button>
        ))}
      </div>
    </div>
  )
}
