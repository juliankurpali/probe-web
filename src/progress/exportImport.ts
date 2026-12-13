import { StoredProgressSchema, type StoredProgress } from "./schema.ts";
import { writeProgress } from "./persist.ts";

export function progressToJson(progress: StoredProgress): string {
  return `${JSON.stringify(progress, null, 2)}\n`;
}

export function parseImportedProgress(text: string): StoredProgress | null {
  try {
    const parsed: unknown = JSON.parse(text);
    const ok = StoredProgressSchema.safeParse(parsed);
    return ok.success ? ok.data : null;
  } catch {
    return null;
  }
}

export function mergeProgress(current: StoredProgress, incoming: StoredProgress): StoredProgress {
  return {
    schema: 1,
    updatedAt: new Date().toISOString(),
    settings: incoming.settings,
    scenes: { ...current.scenes, ...incoming.scenes },
  };
}

export function downloadProgress(progress: StoredProgress): void {
  const blob = new Blob([progressToJson(progress)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "probe-progress.json";
  a.click();
  URL.revokeObjectURL(url);
}

export function applyImportedProgress(current: StoredProgress, text: string): StoredProgress | null {
  const incoming = parseImportedProgress(text);
  if (!incoming) return null;
  const merged = mergeProgress(current, incoming);
  writeProgress(merged);
  return merged;
}
