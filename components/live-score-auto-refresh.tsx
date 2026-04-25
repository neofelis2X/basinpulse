"use client"

import { useEffect, useState } from "react"
import type { LiveScoreResponse } from "@/lib/live-score"

type LiveScoreCacheEntry = {
  data?: LiveScoreResponse
  promise?: Promise<LiveScoreResponse>
}

const liveScoreCache = new Map<string, LiveScoreCacheEntry>()

export function useLiveScoreAutoRefresh({
  basinId,
  initialScore,
}: {
  basinId: string
  initialScore?: LiveScoreResponse
}) {
  const [liveScore, setLiveScore] = useState<LiveScoreResponse | undefined>(initialScore)
  const [isRefreshing, setIsRefreshing] = useState(false)

  useEffect(() => {
    let cancelled = false
    const cached = liveScoreCache.get(basinId)

    if (cached?.data) {
      setLiveScore(cached.data)
      setIsRefreshing(false)
      return () => {
        cancelled = true
      }
    }

    setIsRefreshing(true)
    const entry = cached ?? {}
    if (!entry.promise) {
      entry.promise = fetch(`/api/score/${basinId}`, { cache: "no-store" })
        .then(async (res) => {
          if (!res.ok) throw new Error(`Score API ${res.status}`)
          const json = (await res.json()) as LiveScoreResponse
          entry.data = json
          return json
        })
        .finally(() => {
          delete entry.promise
        })
      liveScoreCache.set(basinId, entry)
    }

    entry.promise
      .then((json) => {
        if (cancelled) return
        setLiveScore(json)
      })
      .catch((err) => {
        if (cancelled) return
        console.warn(`[LiveScoreAutoRefresh] keeping snapshot for basin ${basinId}`, err)
      })
      .finally(() => {
        if (!cancelled) setIsRefreshing(false)
      })

    return () => {
      cancelled = true
    }
  }, [basinId])

  return { liveScore, isRefreshing }
}
