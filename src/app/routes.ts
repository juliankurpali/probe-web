import { isBeatId, isSceneId, type BeatId, type SceneId } from "../scenes/index.ts";
import type { TopicId } from "../topics/index.ts";

export type Screen = "intro" | "map" | "topic" | "topic-scenes" | "scene" | "settings";

export type Route =
  | { screen: "intro" }
  | { screen: "map" }
  | { screen: "settings" }
  | { screen: "topic"; topicId: TopicId; page: number }
  | { screen: "topic-scenes"; topicId: TopicId }
  | { screen: "scene"; sceneId: SceneId; beat: BeatId };

const TOPIC_IDS: TopicId[] = ["jmm", "threads", "io"];

function isTopicId(value: string): value is TopicId {
  return (TOPIC_IDS as string[]).includes(value);
}

export function parseHash(hash: string): Route | null {
  const raw = hash.replace(/^#/, "").replace(/^\//, "");
  if (raw === "" || raw === "intro") return { screen: "intro" };
  if (raw === "map") return { screen: "map" };
  if (raw === "settings") return { screen: "settings" };
  const parts = raw.split("/");
  if (parts[0] === "topic" && parts[1] && isTopicId(parts[1])) {
    if (parts[2] === "scenes") return { screen: "topic-scenes", topicId: parts[1] };
    const page = parts[2] ? Number(parts[2]) : 0;
    if (!Number.isNaN(page) && page >= 0) {
      return { screen: "topic", topicId: parts[1], page };
    }
    return { screen: "topic", topicId: parts[1], page: 0 };
  }
  if (parts[0] === "scene" && parts[1] && isSceneId(parts[1])) {
    const beat = parts[2] && isBeatId(parts[2]) ? parts[2] : "understand";
    return { screen: "scene", sceneId: parts[1], beat };
  }
  return null;
}

export function toHash(route: Route): string {
  switch (route.screen) {
    case "intro":
      return "#/intro";
    case "map":
      return "#/map";
    case "settings":
      return "#/settings";
    case "topic":
      return route.page === 0 ? `#/topic/${route.topicId}` : `#/topic/${route.topicId}/${route.page}`;
    case "topic-scenes":
      return `#/topic/${route.topicId}/scenes`;
    case "scene":
      return `#/scene/${route.sceneId}/${route.beat}`;
  }
}