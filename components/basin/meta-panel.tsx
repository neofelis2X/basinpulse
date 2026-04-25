import type { Basin } from "@/lib/basins"

const COUNTRY_NAMES: Record<string, string> = {
  CH: "Switzerland", DE: "Germany", FR: "France", NL: "Netherlands",
  AU: "Australia", US: "United States", MX: "Mexico",
  PK: "Pakistan", IN: "India", CN: "China", AF: "Afghanistan",
  MM: "Myanmar", LA: "Laos", TH: "Thailand", KH: "Cambodia", VN: "Vietnam",
  BR: "Brazil", PE: "Peru", CO: "Colombia", VE: "Venezuela", EC: "Ecuador", BO: "Bolivia",
}

export function BasinMetaPanel({ basin }: { basin: Basin }) {
  const rows = [
    { k: "Region", v: basin.region },
    { k: "Countries", v: basin.countries.map((c) => COUNTRY_NAMES[c] ?? c).join(", ") },
    { k: "Area", v: `${basin.areaKm2.toLocaleString()} km²` },
    { k: "Population", v: `${basin.populationM.toFixed(1)} million` },
    {
      k: "Bounding box",
      v: `${basin.bbox[0].toFixed(2)}, ${basin.bbox[1].toFixed(2)} → ${basin.bbox[2].toFixed(2)}, ${basin.bbox[3].toFixed(2)}`,
      mono: true,
    },
    {
      k: "Centre",
      v: `${basin.center[0].toFixed(3)}, ${basin.center[1].toFixed(3)}`,
      mono: true,
    },
  ]
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="border-b border-border bg-muted/40 px-4 py-2.5">
        <div className="text-sm font-semibold">Basin profile</div>
      </div>
      <dl className="divide-y divide-border">
        {rows.map((r) => (
          <div key={r.k} className="flex items-baseline justify-between gap-4 px-4 py-2.5">
            <dt className="text-xs uppercase tracking-wider text-muted-foreground">{r.k}</dt>
            <dd className={"text-right text-sm " + (r.mono ? "font-mono text-xs" : "")}>{r.v}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
