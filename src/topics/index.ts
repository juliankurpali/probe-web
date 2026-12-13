import { SCENE_IDS, SCENES, type SceneId, type SceneMeta } from "../scenes/index.ts";

export type TopicId = "jmm" | "runtime" | "io";

export interface TopicMeta {
  id: TopicId;
  title: string;
  summary: string;
  status: "active" | "planned";
  sceneIds: readonly SceneId[];
}

/** Presentation registry for map and chrome. Add topics here; scenes stay in `scenes/`. */
export const TOPICS: readonly TopicMeta[] = [
  {
    id: "jmm",
    title: "Java memory model",
    summary:
      "Eight scenes on lost updates, visibility, volatile, monitors, atomics, and publication.",
    status: "active",
    sceneIds: SCENE_IDS,
  },
  {
    id: "runtime",
    title: "Runtime and scheduling",
    summary: "Thread pools, backpressure, and graceful shutdown. Not built yet.",
    status: "planned",
    sceneIds: [],
  },
  {
    id: "io",
    title: "I/O and latency",
    summary: "Blocking calls, timeouts, and cancellation across threads. Not built yet.",
    status: "planned",
    sceneIds: [],
  },
];

export function topicForScene(sceneId: SceneId): TopicMeta {
  return TOPICS.find((t) => t.sceneIds.includes(sceneId)) ?? TOPICS[0]!;
}

export function scenesForTopic(topic: TopicMeta): SceneMeta[] {
  if (topic.sceneIds.length === 0) return [];
  return SCENES.filter((s) => topic.sceneIds.includes(s.id));
}

export function activeTopics(): TopicMeta[] {
  return TOPICS.filter((t) => t.status === "active");
}

export function plannedTopics(): TopicMeta[] {
  return TOPICS.filter((t) => t.status === "planned");
}