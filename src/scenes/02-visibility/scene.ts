import type { SceneMeta } from "../../content/schema.ts";

export const visibilityMeta: SceneMeta = {
  id: "02-visibility",
  order: 2,
  title: "Visibility",
  question: "A worker loop never stops after the main thread sets a flag. Why?",
  brokenProgram: "broken",
  failOutcome: "r1=1,r2=0",
  fixedProgram: "volatile",
  variants: ["synced"],
  expected: [
    {
      program: "broken",
      mustContain: ["r1=0,r2=0", "r1=1,r2=0"],
      mustExclude: [],
    },
    {
      program: "volatile",
      mustContain: ["r1=1,r2=1"],
      mustExclude: ["r1=1,r2=0"],
    },
    {
      program: "synced",
      mustContain: ["r1=1,r2=1"],
      mustExclude: ["r1=1,r2=0"],
    },
  ],
  predictions: [
    {
      id: "s2-understand-stale",
      beat: "understand",
      prompt: "Main writes flag = 1. The worker reads flag twice. What can the model print?",
      candidates: [
        {
          outcome: "r1=0,r2=0",
          correct: true,
          why: "Both plain reads may still see the initial 0.",
        },
        {
          outcome: "r1=1,r2=0",
          correct: true,
          why: "Plain reads need not be monotonic. A later read can still see 0.",
        },
        {
          outcome: "r1=1,r2=1",
          correct: true,
          why: "The worker may also see the write on both reads.",
        },
        {
          outcome: "only-fresh",
          correct: false,
          why: "Seeing 1 on both reads is allowed, not required. Stale reads remain in the set.",
        },
      ],
    },
    {
      id: "s2-verify-sleep",
      beat: "verify",
      prompt: "If the worker sleeps in the loop, is a plain flag now correct?",
      candidates: [
        {
          outcome: "sleep-fixes",
          correct: false,
          why: "Sleep changes timing. It does not add a happens-before edge.",
        },
        {
          outcome: "sleep-not-a-fix",
          correct: true,
          why: "The model still allows a stale read. Sleep is not a memory rule.",
        },
      ],
    },
  ],
  apply: {
    start: "broken",
    allowedEdits: ["volatile", "synchronized"],
    accept: { mustExclude: ["r1=1,r2=0"], mustContain: [] },
    minimalFixes: [
      { id: "volatile", description: "volatile flag", programs: "volatile" },
      { id: "synchronized", description: "same lock on the write and both reads", programs: "synced" },
    ],
    hints: [
      {
        trigger: "plain",
        text: "A volatile keeps the flag's order consistent for every read. It does not make the loop faster, and it does not promise the loop stops in a time bound.",
      },
    ],
  },
  verify: {
    breakIt: {
      start: "volatile",
      target: "r1=1,r2=0",
      explanation:
        "A plain flag can be read as 1 and then 0. Volatile reads of the same variable are monotonic in synchronization order.",
    },
    explorePrompts: ["Can the worker read true and then false?"],
  },
  modelCovers: "Plain versus volatile reads of one variable, monotonicity.",
  modelDoesNot: "Liveness (whether the loop ever ends), JIT hoisting itself.",
};
