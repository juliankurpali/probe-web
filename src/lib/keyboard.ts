import { parseHash } from "../app/routes.ts";
import { playableScenesForTopic, topicById } from "../topics/index.ts";
import { isUnlocked, useSession } from "../progress/store.ts";

function typing(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
}

export function onProbeKey(event: KeyboardEvent): void {
  const session = useSession.getState();
  if (event.key === "Escape") {
    if (session.helpOpen) {
      event.preventDefault();
      session.setHelp(false);
      return;
    }
    if (session.introOpen) {
      event.preventDefault();
      session.setIntro(false);
      return;
    }
  }

  if (typing(event.target)) return;

  if (event.key === "?" || (event.key === "/" && event.shiftKey)) {
    event.preventDefault();
    session.setHelp(!session.helpOpen);
    return;
  }

  if (session.helpOpen || session.introOpen) return;

  if (event.key === " " && session.screen === "scene") {
    event.preventDefault();
    session.togglePlay();
    return;
  }
  if (event.key === "ArrowRight" && event.shiftKey) {
    event.preventDefault();
    session.shiftBeat(1);
    return;
  }
  if (event.key === "ArrowLeft" && event.shiftKey) {
    event.preventDefault();
    session.shiftBeat(-1);
    return;
  }
  if (event.key === "ArrowRight" && session.screen === "scene") {
    event.preventDefault();
    session.stepBy(1);
    return;
  }
  if (event.key === "ArrowLeft" && session.screen === "scene") {
    event.preventDefault();
    session.stepBy(-1);
    return;
  }
  if (event.key === "r" || event.key === "R") {
    if (session.screen === "scene") {
      event.preventDefault();
      session.resetStage();
    }
    return;
  }
  if (event.key === "s" || event.key === "S") {
    if (session.screen === "scene") {
      event.preventDefault();
      session.skipToEnd();
    }
    return;
  }
  if (event.key === "Home" && session.screen === "scene") {
    event.preventDefault();
    session.resetStage();
    return;
  }
  if (event.key === "End" && session.screen === "scene") {
    event.preventDefault();
    session.skipToEnd();
    return;
  }

  if (!/^[1-9]$/.test(event.key)) return;

  const route = parseHash(window.location.hash);
  const onTopicScenes =
    session.screen === "topic-scenes" || route?.screen === "topic-scenes";
  if (!onTopicScenes) return;

  const topicId = route?.screen === "topic-scenes" ? route.topicId : session.topicId;
  const topic = topicById(topicId);
  const scenes = playableScenesForTopic(topic);
  const scene = scenes[Number(event.key) - 1];
  if (!scene) return;

  event.preventDefault();
  const locked = !isUnlocked(session.progress, scene.id);
  session.go({
    screen: "scene",
    sceneId: scene.id,
    beat: locked ? "experiment" : "understand",
  });
}