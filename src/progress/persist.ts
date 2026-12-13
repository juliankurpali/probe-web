import {
  BACKUP_KEY,
  STORAGE_KEY,
  StoredProgressSchema,
  defaultProgress,
  type StoredProgress,
} from "./schema.ts";

export type LoadResult = {
  progress: StoredProgress;
  notice: string | null;
  persistable: boolean;
};

function storage(): Storage | null {
  try {
    const s = window.localStorage;
    const k = "__probe_probe";
    s.setItem(k, "1");
    s.removeItem(k);
    return s;
  } catch {
    return null;
  }
}

/** The only write path for persisted progress. */
export function writeProgress(progress: StoredProgress): boolean {
  const s = storage();
  if (!s) return false;
  const next = { ...progress, updatedAt: new Date().toISOString() };
  s.setItem(STORAGE_KEY, JSON.stringify(next));
  return true;
}

export function loadProgress(): LoadResult {
  const s = storage();
  if (!s) {
    return {
      progress: defaultProgress(),
      notice: "Progress will not persist on this device.",
      persistable: false,
    };
  }
  const raw = s.getItem(STORAGE_KEY);
  if (!raw) {
    return { progress: defaultProgress(), notice: null, persistable: true };
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    const ok = StoredProgressSchema.safeParse(parsed);
    if (ok.success) return { progress: ok.data, notice: null, persistable: true };
    s.setItem(BACKUP_KEY, raw);
    s.removeItem(STORAGE_KEY);
    return {
      progress: defaultProgress(),
      notice: "Saved progress was invalid. It was moved aside and you are starting clean.",
      persistable: true,
    };
  } catch {
    s.setItem(BACKUP_KEY, raw);
    s.removeItem(STORAGE_KEY);
    return {
      progress: defaultProgress(),
      notice: "Saved progress was invalid. It was moved aside and you are starting clean.",
      persistable: true,
    };
  }
}

export function hasStoredProgress(): boolean {
  const s = storage();
  return Boolean(s?.getItem(STORAGE_KEY));
}
