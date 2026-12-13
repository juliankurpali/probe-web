import type { BeatId, SceneId } from "../scenes/index.ts";

const GOALS: Partial<Record<SceneId, Record<BeatId, string>>> = {
  "01-lost-update": {
    understand: "Guess the totals before you trust the picture.",
    visualize: "Change the program and watch which totals survive.",
    experiment: "Find the schedule that loses an increment.",
    apply: "Make a lost total impossible.",
    verify: "Show you can cause the bug and stop it.",
  },
  "02-visibility": {
    understand: "Guess whether the worker can miss the flag.",
    visualize: "See a stale read, then remove it.",
    experiment: "Step the reads that go backwards in time.",
    apply: "Make the flag visible.",
    verify: "Show that waiting is not a fix.",
  },
  "09-join-read": {
    understand: "Guess what main can print before it joins.",
    visualize: "See why a read above join can still be 0.",
    experiment: "Find the print of 0, then the print of 42.",
    apply: "Join before you read.",
    verify: "Show that sleep is not a join.",
  },
};

export function lessonGoal(sceneId: SceneId, beat: BeatId): string | null {
  return GOALS[sceneId]?.[beat] ?? null;
}