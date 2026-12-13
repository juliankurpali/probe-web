import { sceneDef } from "../content/catalog.ts";
import { SCENE_IDS, SCENES, type SceneId, type SceneMeta } from "../scenes/index.ts";

export type TopicId = "jmm" | "threads" | "io";

export interface TopicMeta {
  id: TopicId;
  title: string;
  summary: string;
  status: "active" | "planned";
  sceneIds: readonly SceneId[];
}

const JMM_SCENES = SCENE_IDS.filter((id) => id !== "09-join-read");

/** Presentation registry for map and chrome. Add topics here; scenes stay in `scenes/`. */
export const TOPICS: readonly TopicMeta[] = [
  {
    id: "jmm",
    title: "Java memory model",
    summary: "Shared fields, lost updates, and flags another thread never sees.",
    status: "active",
    sceneIds: JMM_SCENES,
  },
  {
    id: "threads",
    title: "Thread lifecycle",
    summary: "Start, join, and what main may see while a child thread is still running.",
    status: "active",
    sceneIds: ["09-join-read"],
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

export function playableScenesForTopic(topic: TopicMeta): SceneMeta[] {
  return scenesForTopic(topic).filter((scene) => sceneDef(scene.id));
}

export function activeTopics(): TopicMeta[] {
  return TOPICS.filter((t) => t.status === "active");
}

export function plannedTopics(): TopicMeta[] {
  return TOPICS.filter((t) => t.status === "planned");
}

export function topicById(id: TopicId): TopicMeta {
  const found = TOPICS.find((t) => t.id === id);
  if (!found) throw new Error(`unknown topic ${id}`);
  return found;
}