import { isBeatId, isSceneId, type BeatId, type SceneId } from "../scenes/index.ts";

export type Screen = "intro" | "map" | "scene" | "settings";

export type Route =
  | { screen: "intro" }
  | { screen: "map" }
  | { screen: "settings" }
  | { screen: "scene"; sceneId: SceneId; beat: BeatId };

export function parseHash(hash: string): Route | null {
  const raw = hash.replace(/^#/, "").replace(/^\//, "");
  if (raw === "" || raw === "intro") return { screen: "intro" };
  if (raw === "map") return { screen: "map" };
  if (raw === "settings") return { screen: "settings" };
  const parts = raw.split("/");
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
    case "scene":
      return `#/scene/${route.sceneId}/${route.beat}`;
  }
}
