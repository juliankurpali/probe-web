import { create } from "zustand";
import type { Route, Screen } from "../app/routes.ts";
import { toHash } from "../app/routes.ts";
import { applyMotionAttr } from "../lib/reducedMotion.ts";
import { applyThemeAttr } from "../lib/theme.ts";
import { BEATS, type BeatId, type SceneId } from "../scenes/index.ts";
import { topicForScene, type TopicId } from "../topics/index.ts";
import type { IntroState } from "./schema.ts";
import { writeProgress } from "./persist.ts";
import {
  defaultProgress,
  emptySceneProgress,
  sceneProgressOf,
  type StoredProgress,
} from "./schema.ts";

export interface SessionState {
  screen: Screen;
  topicId: TopicId;
  topicPage: number;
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
  maxStep: number;
  failCount: number;
  stageProgramId: string;
  stageOutcome: string;
  showPo: boolean;
  pictureOpen: boolean;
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
  replayStage: () => void;
  markIntro: (sceneId: SceneId, state: IntroState) => void;
  finishBeat: () => void;
  setHelp: (open: boolean) => void;
  setIntro: (open: boolean) => void;
  setMotion: (motion: StoredProgress["settings"]["motion"]) => void;
  setTheme: (theme: StoredProgress["settings"]["theme"]) => void;
  replaceProgress: (progress: StoredProgress) => void;
  resetProgress: () => void;
  dismissNotice: () => void;
  setApplyDraft: (value: string) => void;
  setMaxStep: (n: number) => void;
  savePrediction: (id: string, choice: string[], correct: boolean) => void;
  markApplyPassed: () => void;
  bumpFailCount: () => void;
  resetFailCount: () => void;
  markBreakIt: () => void;
  setSelfAssessment: (value: "matched" | "partly" | "missed") => void;
  setStageView: (programId: string, outcome: string, showPo?: boolean) => void;
  setPictureOpen: (open: boolean) => void;
  seek: (step: number) => void;
  advancePlay: () => void;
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

export { beatState } from "./schema.ts";

export function isUnlocked(progress: StoredProgress, id: SceneId): boolean {
  const topic = topicForScene(id);
  const i = topic.sceneIds.indexOf(id);
  if (i < 0) return false;
  if (i === 0) return true;
  const prev = topic.sceneIds[i - 1]!;
  return sceneProgressOf(progress, prev).applyPassed;
}

export const useSession = create<SessionState & SessionActions>((set, get) => ({
  screen: "intro",
  topicId: "jmm",
  topicPage: 0,
  sceneId: "01-lost-update",
  beat: "understand",
  step: 0,
  playing: false,
  helpOpen: false,
  introOpen: false,
  notice: null,
  persistable: true,
  progress: defaultProgress(),
  applyDraft: '{"field":"plain","synchronized":false}',
  maxStep: 0,
  failCount: 0,
  stageProgramId: "broken",
  stageOutcome: "",
  showPo: true,
  pictureOpen: false,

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
        stageProgramId: "broken",
        showPo: true,
        pictureOpen: route.beat !== "understand" || Boolean(progress.intros[route.sceneId]?.seen),
        progress: persist(next, persistable),
      });
      return;
    }
    if (route.screen === "topic") {
      set({
        screen: "topic",
        topicId: route.topicId,
        topicPage: route.page,
        playing: false,
      });
      return;
    }
    if (route.screen === "topic-scenes") {
      set({ screen: "topic-scenes", topicId: route.topicId, playing: false });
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
    set((s) => ({
      step: Math.min(s.maxStep, Math.max(0, s.step + delta)),
      playing: false,
    })),
  advancePlay: () =>
    set((s) => {
      if (s.step >= s.maxStep) return { playing: false };
      return { step: s.step + 1 };
    }),
  resetStage: () => set({ step: 0, playing: false }),
  skipToEnd: () => set((s) => ({ playing: false, step: s.maxStep })),
  replayStage: () => set({ step: 0, playing: true }),
  markIntro: (sceneId, state) => {
    const { progress, persistable } = get();
    set({
      progress: persist(
        { ...progress, intros: { ...progress.intros, [sceneId]: state } },
        persistable,
      ),
    });
  },

  finishBeat: () => {
    const { sceneId, beat, persistable, progress } = get();
    const next = patchScene(progress, sceneId, (s) => {
      const beats = { ...s.beats, [beat]: "done" as const };
      const completedAt =
        s.applyPassed && BEATS.every((b) => beats[b] === "done")
          ? (s.completedAt ?? new Date().toISOString())
          : s.completedAt;
      return { ...s, beats, completedAt };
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
  setMaxStep: (maxStep) => set({ maxStep }),
  savePrediction: (id, choice, correct) => {
    const { sceneId, persistable, progress } = get();
    const next = patchScene(progress, sceneId, (s) => ({
      ...s,
      predictions: [
        ...s.predictions.filter((p) => p.id !== id),
        { id, choice, correct, at: new Date().toISOString() },
      ],
    }));
    set({ progress: persist(next, persistable) });
  },
  markApplyPassed: () => {
    const { sceneId, persistable, progress } = get();
    const next = patchScene(progress, sceneId, (s) => ({
      ...s,
      applyPassed: true,
      applyAttempts: s.applyAttempts + 1,
    }));
    set({ progress: persist(next, persistable) });
  },
  bumpFailCount: () => {
    const { sceneId, persistable, progress, failCount } = get();
    const next = patchScene(progress, sceneId, (s) => ({
      ...s,
      applyAttempts: s.applyAttempts + 1,
    }));
    set({ failCount: failCount + 1, progress: persist(next, persistable) });
  },
  resetFailCount: () => set({ failCount: 0 }),
  markBreakIt: () => {
    const { sceneId, persistable, progress } = get();
    const next = patchScene(progress, sceneId, (s) => ({ ...s, breakItPassed: true }));
    set({ progress: persist(next, persistable) });
  },
  setSelfAssessment: (value) => {
    const { sceneId, persistable, progress } = get();
    const next = patchScene(progress, sceneId, (s) => {
      const mastered = s.breakItPassed && value === "matched";
      return {
        ...s,
        selfAssessment: value,
        completedAt: mastered ? (s.completedAt ?? new Date().toISOString()) : s.completedAt,
      };
    });
    set({ progress: persist(next, persistable) });
  },
  setStageView: (stageProgramId, stageOutcome, showPo = true) =>
    set({ stageProgramId, stageOutcome, showPo, step: 0, playing: false }),
  setPictureOpen: (pictureOpen) => set({ pictureOpen }),
  seek: (step) => set({ step, playing: false }),
}));

