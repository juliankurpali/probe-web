export const SCENE_IDS = [
  "01-lost-update",
  "02-visibility",
  "03-happens-before",
  "04-volatile",
  "05-synchronized",
  "06-atomics-cas",
  "07-safe-publication",
  "08-review",
  "09-join-read",
] as const;

export type SceneId = (typeof SCENE_IDS)[number];

export const BEATS = ["understand", "visualize", "experiment", "apply", "verify"] as const;
export type BeatId = (typeof BEATS)[number];

export const BEAT_LABELS: Record<BeatId, string> = {
  understand: "Understand",
  visualize: "Visualize",
  experiment: "Experiment",
  apply: "Apply",
  verify: "Verify",
};

export interface SceneMeta {
  id: SceneId;
  order: number;
  title: string;
  canDo: string;
}

export const SCENES: readonly SceneMeta[] = [
  {
    id: "01-lost-update",
    order: 1,
    title: "Lost update",
    canDo: "Explain why two threads that each add 1 can lose a count.",
  },
  {
    id: "02-visibility",
    order: 2,
    title: "Visibility",
    canDo: "Show why a worker loop can keep seeing a stale flag.",
  },
  {
    id: "03-happens-before",
    order: 3,
    title: "Happens-before",
    canDo: "Tell a sleep-based fix from a happens-before edge.",
  },
  {
    id: "04-volatile",
    order: 4,
    title: "volatile",
    canDo: "Say why a volatile counter still loses updates.",
  },
  {
    id: "05-synchronized",
    order: 5,
    title: "synchronized",
    canDo: "Keep two fields in step with one monitor.",
  },
  {
    id: "06-atomics-cas",
    order: 6,
    title: "Atomics and CAS",
    canDo: "Replace check-then-set so only one thread wins.",
  },
  {
    id: "07-safe-publication",
    order: 7,
    title: "Safe publication",
    canDo: "Stop a reader from seeing a half-built object.",
  },
  {
    id: "08-review",
    order: 8,
    title: "Putting it together",
    canDo: "Find the race in a small service and name the missing edge.",
  },
  {
    id: "09-join-read",
    order: 9,
    title: "Join before read",
    canDo: "Explain why main can print zero if it reads before join.",
  },
];

export function sceneById(id: SceneId): SceneMeta {
  const found = SCENES.find((s) => s.id === id);
  if (!found) throw new Error(`unknown scene ${id}`);
  return found;
}

export function isSceneId(value: string): value is SceneId {
  return (SCENE_IDS as readonly string[]).includes(value);
}

export function isBeatId(value: string): value is BeatId {
  return (BEATS as readonly string[]).includes(value);
}
