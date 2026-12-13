import type { BeatId } from "../scenes/index.ts";

/** Presentation copy for the beat sequencer. Beat ids and routes stay fixed. */
export const BEAT_VERBS: Record<BeatId, string> = {
  understand: "Predict",
  visualize: "Watch",
  experiment: "Probe",
  apply: "Fix",
  verify: "Confirm",
};