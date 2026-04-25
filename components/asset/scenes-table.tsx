"use client"

import { useEffect, useState } from "react"
import { Cloud, Satellite, AlertCircle } from "lucide-react"

type Scene = {
  id: string
  datetime: string
  cloudCover: string | null
  platform: string | null
  collection: string
  bbox: number[] | null
}

export function ScenesTable({
  assetId,
  basinId,
  from,
  to,
  limit = 12,
}: {
  assetId?: string
  basinId?: string
  from?: string
  to?: string
  limit?: number
}) {
  const [scenes, setScenes] = useState<Scene[] | null>(null)
  const [state, setState] = useState<"loading" | "ready" | "error">("loading")
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  useEffect(() => {
    const params = new URLSearchParams()
    if (assetId) params.set("asset", assetId)
    else if (basinId) params.set("basin", basinId)
    if (from) params.set("from", from)
    if (to) params.set("to", to)
    params.set("limit", String(limit))

    let cancelled = false
    setState("loading")
    fetch(`/api/cdse/scenes?${params.toString()}`, { cache: "force-cache" })
      .then(async (r) => {
        const json = await r.json()
        if (cancelled) return
        if (r.ok || json.scenes) {
          setScenes((json.scenes ?? []) as Scene[])
          setState("ready")
        } else {
          setErrorMsg(json?.error ?? `Error ${r.status}`)
          setState("error")
        }
      })
      .catch((e) => {
        if (cancelled) return
        setErrorMsg(e instanceof Error ? e.message : "Network error")
        setState("error")
      })
    return () => {
      cancelled = true
    }
  }, [assetId, basinId, from, to, limit])

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex items-center justify-between border-b border-border bg-muted/40 px-4 py-2.5">
        <div>
          <div className="text-sm font-semibold">Source scenes</div>
          <div className="text-xs text-muted-foreground">
            STAC items used in this asset&apos;s computation
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-muted-foreground">
          <Satellite className="h-3 w-3" />
          CDSE STAC
        </span>
      </div>

      {state === "loading" && (
        <div className="px-4 py-8 text-center text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-2">
            <span className="h-2 w-2 animate-pulse rounded-full bg-primary" />
            Querying STAC catalogue…
          </span>
        </div>
      )}

      {state === "error" && (
        <div className="flex flex-col items-center gap-1 px-4 py-8 text-center text-sm">
          <AlertCircle className="h-4 w-4 text-destructive" />
          <span>Couldn&apos;t reach the STAC catalogue.</span>
          <span className="text-xs text-muted-foreground">{errorMsg}</span>
        </div>
      )}

      {state === "ready" && scenes && scenes.length === 0 && (
        <div className="px-4 py-8 text-center text-sm text-muted-foreground">
          No matching scenes in the selected window.
        </div>
      )}

      {state === "ready" && scenes && scenes.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-background text-left text-[11px] uppercase tracking-wider text-muted-foreground">
                <th className="px-4 py-2 font-medium">Acquisition</th>
                <th className="px-4 py-2 font-medium">Platform</th>
                <th className="px-4 py-2 font-medium text-right">Cloud cover</th>
                <th className="px-4 py-2 font-medium">Scene ID</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {scenes.map((s) => (
                <tr key={s.id} className="hover:bg-muted/40">
                  <td className="px-4 py-2 font-mono text-xs tabular-nums">
                    {s.datetime.replace("T", " ").slice(0, 19)}Z
                  </td>
                  <td className="px-4 py-2 text-xs text-muted-foreground">
                    {s.platform ?? s.collection}
                  </td>
                  <td className="px-4 py-2 text-right">
                    {s.cloudCover !== null ? (
                      <span className="inline-flex items-center gap-1 font-mono text-xs tabular-nums">
                        <Cloud className="h-3 w-3 text-muted-foreground" />
                        {s.cloudCover}%
                      </span>
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </td>
                  <td className="px-4 py-2 truncate font-mono text-[11px] text-muted-foreground">
                    {s.id}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
