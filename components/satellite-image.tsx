"use client"

import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"
import { Satellite, AlertCircle } from "lucide-react"

type Layer = "true" | "ndwi" | "ndvi" | "mndwi"

export type SatelliteImageProps = {
  basinId?: string
  assetId?: string
  layer?: Layer
  width?: number
  height?: number
  /** ISO date YYYY-MM-DD */
  from?: string
  to?: string
  cloudCover?: number
  alt: string
  className?: string
  /** Aspect ratio class, e.g. "aspect-[16/9]". Falls back to explicit height. */
  aspectClassName?: string
  /** Use neutral placeholder treatment for card/list contexts. */
  errorMode?: "diagnostic" | "neutral"
  /** Optional: hide the lower-left layer label in compact card contexts. */
  showLayerChip?: boolean
}

/**
 * Renders a Sentinel-2 image streamed from /api/cdse/image.
 * Falls back to a labelled placeholder when CDSE credentials aren't set
 * (the route returns 503 in that case).
 */
export function SatelliteImage({
  basinId,
  assetId,
  layer = "true",
  width = 1100,
  height = 620,
  from,
  to,
  cloudCover = 30,
  alt,
  className,
  aspectClassName,
  errorMode = "diagnostic",
  showLayerChip = true,
}: SatelliteImageProps) {
  const [state, setState] = useState<"loading" | "ready" | "unconfigured" | "error">("loading")
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  /** Server JSON `hint` when /api/cdse/image returns 503 (e.g. missing ENABLE_LIVE_DATA). */
  const [liveDisabledHint, setLiveDisabledHint] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)

  const params = new URLSearchParams()
  if (assetId) params.set("asset", assetId)
  else if (basinId) params.set("basin", basinId)
  params.set("layer", layer)
  params.set("width", String(width))
  params.set("height", String(height))
  if (from) params.set("from", from)
  if (to) params.set("to", to)
  params.set("cc", String(cloudCover))
  const src = `/api/cdse/image?${params.toString()}`
  const requestedSrc = attempt > 0 ? `${src}&retry=${attempt}` : src

  // Probe HEAD-style with fetch to learn whether CDSE is configured.
  useEffect(() => {
    const controller = new AbortController()
    setState("loading")
    setErrorMsg(null)
    setLiveDisabledHint(null)
    fetch(requestedSrc, { method: "GET", cache: "force-cache", signal: controller.signal })
      .then(async (r) => {
        if (r.ok) {
          setState("ready")
        } else if (r.status === 503) {
          try {
            const j = (await r.json()) as { hint?: unknown; error?: unknown }
            if (j?.hint != null) setLiveDisabledHint(String(j.hint))
          } catch {
            /* ignore */
          }
          setState("unconfigured")
        } else {
          let msg = `Sentinel Hub error ${r.status}`
          try {
            const j = await r.json()
            if (j?.error) msg = String(j.error)
          } catch {
            /* ignore */
          }
          setErrorMsg(msg)
          setState("error")
        }
      })
      .catch((e) => {
        // Ignore local aborts caused by unmount/navigation or superseded requests.
        if (e instanceof Error && e.name === "AbortError") return
        setErrorMsg(e instanceof Error ? e.message : "Network error")
        setState("error")
      })
    return () => {
      controller.abort()
    }
  }, [requestedSrc])

  useEffect(() => {
    setAttempt(0)
  }, [src])

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-lg border border-border bg-muted",
        aspectClassName,
        className,
      )}
      style={!aspectClassName ? { aspectRatio: `${width} / ${height}` } : undefined}
    >
      {state === "ready" && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={requestedSrc}
          alt={alt}
          className="h-full w-full object-cover"
          loading="lazy"
          decoding="async"
          onError={(event) => {
            const img = event.currentTarget
            const failedSrc = img.currentSrc || img.src || ""
            if (attempt < 1) {
              setAttempt((n) => n + 1)
              setState("loading")
              setErrorMsg("Retrying tile fetch after a transient imagery error…")
              return
            }
            const lower = failedSrc.toLowerCase()
            if (lower.includes("operation was aborted") || lower.includes("aborterror")) {
              // Treat abort-like failures as transient and non-noisy in detail panels.
              setErrorMsg("Tile request timed out. Please try again.")
            } else {
              setErrorMsg("Tile fetch failed.")
            }
            setState("error")
          }}
        />
      )}

      {state === "loading" && (
        <div className="flex h-full w-full items-center justify-center text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-2">
            <span className="h-2 w-2 animate-pulse rounded-full bg-primary" />
            Fetching Sentinel-2 tile…
          </span>
        </div>
      )}

      {state === "unconfigured" && (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-primary/10 via-accent/10 to-primary/5 p-6 text-center">
          <Satellite className="h-6 w-6 text-primary" />
          <div className="text-sm font-medium">Live Sentinel-2 imagery ready to wire up</div>
          {liveDisabledHint ? (
            <p className="max-w-md text-xs leading-relaxed text-muted-foreground">{liveDisabledHint}</p>
          ) : (
            <p className="max-w-sm text-xs leading-relaxed text-muted-foreground">
              On the server, set <code className="rounded bg-muted px-1 font-mono text-[11px]">ENABLE_LIVE_DATA</code>{" "}
              to <code className="rounded bg-muted px-1 font-mono text-[11px]">true</code> and add{" "}
              <code className="rounded bg-muted px-1 font-mono text-[11px]">CDSE_CLIENT_ID</code> /{" "}
              <code className="rounded bg-muted px-1 font-mono text-[11px]">CDSE_CLIENT_SECRET</code> (Vercel
              project env) so this route can call the Copernicus Data Space Ecosystem.
            </p>
          )}
        </div>
      )}

      {state === "error" &&
        (errorMode === "neutral" ? (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-muted via-muted/80 to-muted/60 p-6 text-center">
            <span className="text-xs text-muted-foreground">Sentinel-2 preview unavailable</span>
          </div>
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-6 text-center">
            <AlertCircle className="h-5 w-5 text-destructive" />
            <div className="text-sm font-medium">Couldn&apos;t load tile</div>
            <p className="max-w-sm text-xs text-muted-foreground">{errorMsg}</p>
          </div>
        ))}

      {state === "ready" && (
        <>
          {showLayerChip && (
            <div className="absolute bottom-2 left-2 inline-flex items-center gap-1.5 rounded-md bg-background/80 px-2 py-1 text-[11px] font-medium text-foreground backdrop-blur">
              <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-primary" />
              {layerLabel(layer)}
            </div>
          )}
          <div className="absolute bottom-2 right-2 rounded-md bg-background/80 px-2 py-1 font-mono text-[10px] text-muted-foreground backdrop-blur">
            Sentinel-2 L2A
          </div>
        </>
      )}
    </div>
  )
}

function layerLabel(l: Layer): string {
  switch (l) {
    case "true":
      return "True colour"
    case "ndwi":
      return "NDWI — water"
    case "ndvi":
      return "NDVI — vegetation"
    case "mndwi":
      return "MNDWI — surface water"
  }
}
