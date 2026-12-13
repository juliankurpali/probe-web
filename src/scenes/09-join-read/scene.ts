import type { SceneMeta } from "../../content/schema.ts";

export const joinReadMeta: SceneMeta = {
  id: "09-join-read",
  order: 9,
  title: "Join before read",
  question: "Main reads while a child thread is still running. What can it see?",
  brokenProgram: "broken",
  failOutcome: "r1=0",
  fixedProgram: "fixed",
  variants: [],
  expected: [
    { program: "broken", mustContain: ["r1=0", "r1=42"], mustExclude: [] },
    { program: "fixed", mustContain: ["r1=42"], mustExclude: ["r1=0"] },
  ],
  predictions: [
    {
      id: "s9-understand-r1",
      beat: "understand",
      prompt: "Main may read value before join completes. What can it print?",
      candidates: [
        {
          outcome: "r1=0",
          correct: true,
          why: "The read can run before the child writes 42.",
        },
        {
          outcome: "r1=42",
          correct: true,
          why: "The child may finish first, so the read can see 42.",
        },
        {
          outcome: "r1-only-42",
          correct: false,
          why: "Both prints stay in the outcome set until join orders the read after the child.",
        },
      ],
    },
    {
      id: "s9-verify-join",
      beat: "verify",
      prompt: "Does moving the read to after join remove r1=0 from the model?",
      candidates: [
        {
          outcome: "join-orders",
          correct: true,
          why: "Join happens-before the read. The child write is visible.",
        },
        {
          outcome: "sleep-orders",
          correct: false,
          why: "Sleep does not add a happens-before edge in the model.",
        },
      ],
    },
  ],
  apply: {
    start: "broken",
    allowedEdits: ["synchronized"],
    accept: { mustExclude: ["r1=0"], mustContain: ["r1=42"] },
    minimalFixes: [
      {
        id: "join-first",
        description: "Join the child before main reads value",
        programs: "fixed",
      },
    ],
    hints: [
      {
        trigger: "plain",
        text: "Leaving the read before join keeps r1=0 in the set. Join first, then read.",
      },
    ],
  },
  verify: {
    breakIt: {
      start: "fixed",
      target: "r1=0",
      explanation: "Reading before join brings back the early read of the initial 0.",
    },
    explorePrompts: ["Find a run where main prints 0.", "Find a run where main prints 42."],
  },
  modelCovers: "Thread start, join, and happens-before to later reads on the same thread.",
  modelDoesNot: "ExecutorService submit, Future.get, or pool lifecycle.",
};