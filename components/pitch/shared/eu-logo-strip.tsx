const LOGOS = [
  { name: "Copernicus Sentinel-2", badge: "Optical · 10 m", highlight: false },
  { name: "Copernicus Sentinel-1 SAR", badge: "SAR · 6-day", highlight: false },
  { name: "Copernicus ERA5 / CDS", badge: "ERA5 · global", highlight: false },
  { name: "Galileo / EGNOS", badge: "< 1 m accuracy", highlight: true },
]

export function EuLogoStrip() {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {LOGOS.map((l) => (
        <div
          key={l.name}
          className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 ${
            l.highlight
              ? "border-yellow-500/40 bg-yellow-500/10 text-yellow-300"
              : "border-primary/20 bg-primary/8 text-primary"
          }`}
        >
          <span className="text-[11px] font-semibold">{l.name}</span>
          <span className="font-mono text-[10px] opacity-70">{l.badge}</span>
        </div>
      ))}
    </div>
  )
}
