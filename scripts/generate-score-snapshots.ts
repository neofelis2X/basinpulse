import { mkdir, rename, writeFile } from "node:fs/promises"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { buildAllScoreSnapshots } from "../lib/score-snapshot-builder"

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const outputPath = join(root, "data", "score-snapshots", "index.json")

const snapshotFile = buildAllScoreSnapshots()

await mkdir(dirname(outputPath), { recursive: true })
await writeFile(`${outputPath}.tmp`, `${JSON.stringify(snapshotFile, null, 2)}\n`, "utf8")
await rename(`${outputPath}.tmp`, outputPath)

console.log(`Generated ${snapshotFile.snapshots.length} score snapshots at ${outputPath}`)
