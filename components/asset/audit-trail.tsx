import type { Asset } from "@/lib/basins"
import type { LiveScoreResponse } from "@/lib/live-score"
import { Hash, GitCommitVertical, FileCheck2, Lock, Satellite } from "lucide-react"

/**
 * Renders the lineage that an external auditor would replay:
 *   asset bbox → STAC query → evalscript hash → score function → score
 *
 * Hashes are deterministic from the asset id so the page stays stable.
 */
export function AuditTrail({ asset, liveScore }: { asset: Asset; liveScore?: LiveScoreResponse }) {
  const seed = hash(asset.id)
  const evalHashes = {
    truecolor: shortHash(seed, "truecolor"),
    ndwi: liveScore?.provenance.evalscript.hash ?? shortHash(seed, "ndwi"),
    ndvi: liveScore?.provenance.evalscript.hash ?? shortHash(seed, "ndvi"),
    mndwi: liveScore?.provenance.evalscript.hash ?? shortHash(seed, "mndwi"),
  }
  const scoreVersion = liveScore?.provenance.methodology ?? "bhs-v0.4.2"
  const computedAt = liveScore?.provenance.computedAt ?? new Date().toISOString().slice(0, 19) + "Z"
  const scenes = liveScore?.provenance.scenes.slice(0, 3).map((scene) => scene.id).join("\n")

  const steps: Array<{
    icon: typeof Hash
    title: string
    body: React.ReactNode
    code?: string
  }> = [
    {
      icon: Hash,
      title: "Asset footprint",
      body: (
        <>
          Pixel-aligned bounding box in EPSG:4326. All downstream calculations are clipped to this geometry.
        </>
      ),
      code: asset.bbox.map((c) => c.toFixed(5)).join(", "),
    },
    {
      icon: GitCommitVertical,
      title: "Evalscript versions",
      body: <>Pinned, content-addressed evalscripts. Replayable byte-for-byte.</>,
      code: liveScore
        ? `${liveScore.provenance.evalscript.id}@${liveScore.provenance.evalscript.hash}\noutputs=${liveScore.provenance.evalscript.outputs.join(",")}`
        : `truecolor@${evalHashes.truecolor}\nndwi@${evalHashes.ndwi}\nndvi@${evalHashes.ndvi}\nmndwi@${evalHashes.mndwi}`,
    },
    {
      icon: Satellite,
      title: "Source scenes",
      body: <>Recent STAC scene IDs attached to the score run for replay and audit checks.</>,
      code: scenes || "No STAC scene IDs attached",
    },
    {
      icon: FileCheck2,
      title: "Scoring function",
      body: (
        <>
          Sub-indices weighted via{" "}
          <code className="rounded bg-muted px-1 font-mono text-[11px]">{scoreVersion}</code>.
          Coefficients published in the methodology paper.
        </>
      ),
      code: liveScore
        ? `quantity*${liveScore.weights.quantity} + habitat*${liveScore.weights.habitat} + quality*${liveScore.weights.quality}`
        : `quantity*0.30 + quality*0.25 + habitat*0.20 + withdrawal*0.15 + regulatory*0.10`,
    },
    {
      icon: Lock,
      title: "Computation provenance",
      body: <>Run signature stored alongside the score; matches the public methodology registry.</>,
      code: `run=${liveScore?.provenance.evalscript.hash ?? shortHash(seed, "run")} · at=${computedAt}`,
    },
    ...(asset.galileo?.enhanced
      ? [
          {
            icon: Satellite,
            title: "Galileo / EGNOS positioning",
            body: (
              <>
                Asset coordinates certified via EGNOS-augmented Galileo. Sub-meter accuracy
                enables precise pixel-level evalscript clipping and unambiguous HydroBASIN
                attribution across supply-chain boundaries.
              </>
            ),
            code: `accuracy=${asset.galileo.positionAccuracyM}m · certified=${asset.galileo.certifiedAt}`,
          },
        ]
      : []),
  ]

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="border-b border-border bg-muted/40 px-4 py-2.5">
        <div className="text-sm font-semibold">Audit trail</div>
        <div className="text-xs text-muted-foreground">
          Replay the exact computation that produced this asset&apos;s score
        </div>
      </div>
      <ol className="divide-y divide-border">
        {steps.map((s) => (
          <li key={s.title} className="flex items-start gap-3 px-4 py-3">
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
              <s.icon className="h-3.5 w-3.5" />
            </span>
            <div className="flex flex-1 flex-col gap-1.5">
              <div className="text-sm font-medium">{s.title}</div>
              <div className="text-xs leading-relaxed text-muted-foreground">{s.body}</div>
              {s.code && (
                <pre className="overflow-x-auto rounded-md border border-border bg-muted/40 px-3 py-2 font-mono text-[11px] leading-relaxed text-foreground/90">
                  {s.code}
                </pre>
              )}
            </div>
          </li>
        ))}
      </ol>
    </div>
  )
}

/** Tiny deterministic hash so the demo is stable. */
function hash(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}
function shortHash(seed: number, salt: string): string {
  const h = (hash(salt) ^ seed) >>> 0
  return h.toString(16).padStart(8, "0").slice(0, 12)
}
