import { z } from "zod";
import { SCENE_IDS, type BeatId, type SceneId } from "../scenes/index.ts";

export const STORAGE_KEY = "probe:v1";
export const BACKUP_KEY = "probe:v1:backup";

const BeatState = z.enum(["seen", "done"]).nullable();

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

export const StoredProgressSchema = z.object({
  schema: z.literal(1),
  updatedAt: z.string(),
  scenes: z.record(z.string(), SceneProgressSchema),
  settings: z.object({
    motion: z.enum(["system", "reduced", "full"]),
    theme: z.enum(["system", "light", "dark"]),
  }),
});

export type SceneProgress = z.infer<typeof SceneProgressSchema>;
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
    schema: 1,
    updatedAt: new Date().toISOString(),
    scenes,
    settings: { motion: "system", theme: "system" },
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

