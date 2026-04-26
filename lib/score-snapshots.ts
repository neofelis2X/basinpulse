import snapshotFile from "@/data/score-snapshots/index.json"
import { buildAllScoreSnapshots, type ScoreSnapshot, type ScoreSnapshotFile } from "@/lib/score-snapshot-builder"

export type { ScoreSnapshot, ScoreSnapshotFile } from "@/lib/score-snapshot-builder"

const prepared = snapshotFile as unknown as ScoreSnapshotFile
const fallback = prepared.snapshots.length > 0 ? prepared : buildAllScoreSnapshots("1970-01-01T00:00:00.000Z")

export function getAllScoreSnapshots(): ScoreSnapshot[] {
  return fallback.snapshots
}

export function getScoreSnapshot(basinId: string): ScoreSnapshot | null {
  return fallback.snapshots.find((snapshot) => snapshot.basinId === basinId) ?? null
}

export function getScoreSnapshotFile(): ScoreSnapshotFile {
  return fallback
}
