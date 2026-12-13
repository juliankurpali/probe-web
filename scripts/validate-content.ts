/**
 * Build-time content check (section 8.3).
 *
 * Phase 1 skeleton: there are no scene files yet. When Phase 2+ adds
 * src/scenes/**\/scene.ts, this script will:
 * - enumerate each program
 * - fail if a mustContain outcome is missing
 * - fail if a mustExclude outcome is produced
 * - check Apply accept sets, notes, and prediction correctness
 */
import { existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

function sceneFiles(root: string): string[] {
  if (!existsSync(root)) return [];
  const out: string[] = [];
  const walk = (dir: string): void => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) walk(path);
      else if (name === "scene.ts") out.push(path);
    }
  };
  walk(root);
  return out;
}

const files = sceneFiles("src/scenes");
if (files.length === 0) {
  console.log("validate-content: no scenes yet; skeleton ok");
  process.exit(0);
}

console.error("validate-content: scene files exist but the checker is still a skeleton");
process.exit(1);
