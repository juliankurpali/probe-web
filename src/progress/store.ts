import { create } from "zustand";
import type { Route, Screen } from "../app/routes.ts";
import { toHash } from "../app/routes.ts";
import { applyMotionAttr } from "../lib/reducedMotion.ts";
import { applyThemeAttr } from "../lib/theme.ts";
import { BEATS, SCENE_IDS, type BeatId, type SceneId } from "../scenes/index.ts";
import { writeProgress } from "./persist.ts";
import {
  defaultProgress,
  emptySceneProgress,
  sceneProgressOf,
  type StoredProgress,
} from "./schema.ts";

export interface SessionState {
  screen: Screen;
  sceneId: SceneId;
  beat: BeatId;
  step: number;
  playing: boolean;
  helpOpen: boolean;
  introOpen: boolean;
  notice: string | null;
  persistable: boolean;
  progress: StoredProgress;
  applyDraft: string;
}

interface SessionActions {
  hydrate: (progress: StoredProgress, notice: string | null, persistable: boolean) => void;
  go: (route: Route) => void;
  setBeat: (beat: BeatId) => void;
  shiftBeat: (delta: number) => void;
  togglePlay: () => void;
  stepBy: (delta: number) => void;
  resetStage: () => void;
  skipToEnd: () => void;
  finishBeat: () => void;
  setHelp: (open: boolean) => void;
  setIntro: (open: boolean) => void;
  setMotion: (motion: StoredProgress["settings"]["motion"]) => void;
  setTheme: (theme: StoredProgress["settings"]["theme"]) => void;
  replaceProgress: (progress: StoredProgress) => void;
  resetProgress: () => void;
  dismissNotice: () => void;
  setApplyDraft: (value: string) => void;
}

function persist(progress: StoredProgress, persistable: boolean): StoredProgress {
  if (persistable) writeProgress(progress);
  applyThemeAttr(progress.settings.theme);
  applyMotionAttr(progress.settings.motion);
  return progress;
}

function patchScene(
  progress: StoredProgress,
  sceneId: SceneId,
  fn: (s: ReturnType<typeof emptySceneProgress>) => ReturnType<typeof emptySceneProgress>,
): StoredProgress {
  const current = sceneProgressOf(progress, sceneId);
  return {
    ...progress,
    scenes: { ...progress.scenes, [sceneId]: fn({ ...current, beats: { ...current.beats } }) },
  };
}

export function isUnlocked(progress: StoredProgress, id: SceneId): boolean {
  if (id === "01-lost-update") return true;
  const i = SCENE_IDS.indexOf(id);
  const prev = SCENE_IDS[i - 1];
  if (!prev) return false;
  return sceneProgressOf(progress, prev).applyPassed;
}

export const useSession = create<SessionState & SessionActions>((set, get) => ({
  screen: "intro",
  sceneId: "01-lost-update",
  beat: "understand",
  step: 0,
  playing: false,
  helpOpen: false,
  introOpen: false,
  notice: null,
  persistable: true,
  progress: defaultProgress(),
  applyDraft: "",

  hydrate: (progress, notice, persistable) => {
    applyThemeAttr(progress.settings.theme);
    applyMotionAttr(progress.settings.motion);
    set({ progress, notice, persistable });
  },

  go: (route) => {
    const hash = toHash(route);
    if (window.location.hash !== hash) window.location.hash = hash;
    if (route.screen === "scene") {
      const { persistable, progress } = get();
      const next = patchScene(progress, route.sceneId, (s) => {
        const cur = s.beats[route.beat];
        return { ...s, beats: { ...s.beats, [route.beat]: cur === "done" ? "done" : "seen" } };
      });
      set({
        screen: "scene",
        sceneId: route.sceneId,
        beat: route.beat,
        step: 0,
        playing: false,
        progress: persist(next, persistable),
      });
      return;
    }
    set({ screen: route.screen, playing: false });
  },

  setBeat: (beat) => get().go({ screen: "scene", sceneId: get().sceneId, beat }),

  shiftBeat: (delta) => {
    const i = BEATS.indexOf(get().beat);
    const next = BEATS[i + delta];
    if (next) get().setBeat(next);
  },

  togglePlay: () => set((s) => ({ playing: !s.playing })),
  stepBy: (delta) =>
    set((s) => ({ step: Math.max(0, s.step + delta), playing: false })),
  resetStage: () => set({ step: 0, playing: false }),
  skipToEnd: () => set({ playing: false }),

  finishBeat: () => {
    const { sceneId, beat, persistable, progress } = get();
    const next = patchScene(progress, sceneId, (s) => {
      const beats = { ...s.beats, [beat]: "done" as const };
      const applyPassed = beat === "apply" ? true : s.applyPassed;
      const completedAt =
        applyPassed && BEATS.every((b) => beats[b] === "done")
          ? (s.completedAt ?? new Date().toISOString())
          : s.completedAt;
      return { ...s, beats, applyPassed, completedAt };
    });
    set({ progress: persist(next, persistable) });
  },

  setHelp: (helpOpen) => set({ helpOpen }),
  setIntro: (introOpen) => set({ introOpen }),

  setMotion: (motion) => {
    const { progress, persistable } = get();
    set({ progress: persist({ ...progress, settings: { ...progress.settings, motion } }, persistable) });
  },
  setTheme: (theme) => {
    const { progress, persistable } = get();
    set({ progress: persist({ ...progress, settings: { ...progress.settings, theme } }, persistable) });
  },
  replaceProgress: (progress) => {
    const { persistable } = get();
    set({ progress: persist(progress, persistable) });
  },
  resetProgress: () => {
    const { persistable } = get();
    set({ progress: persist(defaultProgress(), persistable), step: 0, playing: false });
  },
  dismissNotice: () => set({ notice: null }),
  setApplyDraft: (applyDraft) => set({ applyDraft }),
}));
