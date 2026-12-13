import type { SceneMeta } from "../../content/schema.ts";

export const lostUpdateMeta: SceneMeta = {
  id: "01-lost-update",
  order: 1,
  title: "Lost update",
  question: "Two threads each add 1 to a counter. Why can the total be short?",
  brokenProgram: "broken",
  failOutcome: "count=1",
  fixedProgram: "atomic",
  variants: ["volatile", "synced", "three"],
  expected: [
    { program: "broken", mustContain: ["count=1", "count=2"], mustExclude: ["count=0"] },
    { program: "volatile", mustContain: ["count=1"], mustExclude: [] },
    { program: "synced", mustContain: ["count=2"], mustExclude: ["count=1"] },
    { program: "atomic", mustContain: ["count=2"], mustExclude: ["count=1"] },
    { program: "three", mustContain: ["count=1", "count=2", "count=3"], mustExclude: ["count=0"] },
  ],
  predictions: [
    {
      id: "s1-understand-total",
      beat: "understand",
      prompt: "After both threads run count++ once and join, what totals can appear?",
      candidates: [
        {
          outcome: "count=2",
          correct: true,
          why: "One thread can read the other's write, so both increments land.",
        },
        {
          outcome: "count=1",
          correct: true,
          why: "Both threads can read 0 and both write 1. One increment is lost.",
        },
        {
          outcome: "count=0",
          correct: false,
          why: "Join happens-after both writes. The print cannot still see the initial 0.",
        },
      ],
    },
    {
      id: "s1-verify-three",
      beat: "verify",
      prompt: "Three threads each run plain count++ once. Which finals can the model produce?",
      candidates: [
        { outcome: "count=1", correct: true, why: "All three can read 0 and write 1." },
        { outcome: "count=2", correct: true, why: "Some increments can see others; some can still collide." },
        { outcome: "count=3", correct: true, why: "Each increment can see the previous write." },
        { outcome: "count=0", correct: false, why: "Join still happens-after the writes." },
      ],
    },
  ],
  apply: {
    start: "broken",
    allowedEdits: ["volatile", "synchronized", "atomic"],
    accept: { mustExclude: ["count=1"], mustContain: ["count=2"] },
    minimalFixes: [
      { id: "atomic", description: "AtomicInteger.incrementAndGet", programs: "atomic" },
      { id: "synchronized", description: "synchronized around each increment", programs: "synced" },
    ],
    hints: [
      {
        trigger: "volatile",
        text: "Making count volatile does not fix this. The read and write are still two separate steps, and another thread can run between them.",
      },
    ],
  },
  verify: {
    breakIt: {
      start: "atomic",
      target: "count=1",
      explanation:
        "Replacing the atomic with a plain read and write brings back the two separate steps.",
    },
    explorePrompts: [
      "Find the run where the final value is 1.",
      "Find a run where it is 2.",
    ],
  },
  modelCovers:
    "Plain reads, program order, interleavings, synchronized and atomic updates.",
  modelDoesNot: "Cache effects, hardware coherence, JIT rewriting of the loop.",
};
