import { z } from "zod";
import { SCENE_IDS, type BeatId, type SceneId } from "../scenes/index.ts";

export const STORAGE_KEY = "probe:v1";
export const BACKUP_KEY = "probe:v1:backup";

const BeatState = z.enum(["seen", "done"]).nullable();
const SettingsSchema = z.object({
  motion: z.enum(["system", "reduced", "full"]),
  theme: z.enum(["system", "light", "dark"]),
});

export const SceneProgressSchema = z.object({
  beats: z.object({
    understand: BeatState,
    visualize: BeatState,
    experiment: BeatState,
    apply: BeatState,
    verify: BeatState,
  }),
  predictions: z.array(
    z.object({
      id: z.string(),
      choice: z.array(z.string()),
      correct: z.boolean(),
      at: z.string(),
    }),
  ),
  applyPassed: z.boolean(),
  applyAttempts: z.number().int(),
  breakItPassed: z.boolean(),
  selfAssessment: z.enum(["matched", "partly", "missed"]).nullable(),
  completedAt: z.string().nullable(),
});

export const IntroStateSchema = z.object({
  seen: z.boolean(),
  skipped: z.boolean(),
});

const ProgressV1Schema = z.object({
  schema: z.literal(1),
  updatedAt: z.string(),
  scenes: z.record(z.string(), SceneProgressSchema),
  settings: SettingsSchema,
});

export const StoredProgressSchema = z.object({
  schema: z.literal(2),
  updatedAt: z.string(),
  scenes: z.record(z.string(), SceneProgressSchema),
  settings: SettingsSchema,
  intros: z.record(z.string(), IntroStateSchema),
});

export type SceneProgress = z.infer<typeof SceneProgressSchema>;
export type IntroState = z.infer<typeof IntroStateSchema>;
export type StoredProgress = z.infer<typeof StoredProgressSchema>;

export function emptySceneProgress(): SceneProgress {
  return {
    beats: {
      understand: null,
      visualize: null,
      experiment: null,
      apply: null,
      verify: null,
    },
    predictions: [],
    applyPassed: false,
    applyAttempts: 0,
    breakItPassed: false,
    selfAssessment: null,
    completedAt: null,
  };
}

export function defaultProgress(): StoredProgress {
  const scenes: StoredProgress["scenes"] = {};
  for (const id of SCENE_IDS) scenes[id] = emptySceneProgress();
  return {
    schema: 2,
    updatedAt: new Date().toISOString(),
    scenes,
    settings: { motion: "system", theme: "system" },
    intros: {},
  };
}

export function migrateProgress(raw: unknown): StoredProgress | null {
  const v2 = StoredProgressSchema.safeParse(raw);
  if (v2.success) return v2.data;
  const v1 = ProgressV1Schema.safeParse(raw);
  if (!v1.success) return null;
  return {
    schema: 2,
    updatedAt: v1.data.updatedAt,
    scenes: v1.data.scenes,
    settings: v1.data.settings,
    intros: {},
  };
}

export function sceneProgressOf(progress: StoredProgress, id: SceneId): SceneProgress {
  return progress.scenes[id] ?? emptySceneProgress();
}

export function beatState(
  progress: StoredProgress,
  id: SceneId,
  beat: BeatId,
): "seen" | "done" | null {
  return sceneProgressOf(progress, id).beats[beat];
}
