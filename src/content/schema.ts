import { z } from "zod";

export const SceneSchema = z.object({
  id: z.string().regex(/^[0-9]{2}-[a-z-]+$/),
  order: z.number().int().min(1).max(16),
  title: z.string().min(3).max(60),
  question: z.string().min(10).max(160),
  brokenProgram: z.string(),
  failOutcome: z.string().min(1),
  fixedProgram: z.string().optional(),
  variants: z.array(z.string()).default([]),
  expected: z.array(
    z.object({
      program: z.string(),
      mustContain: z.array(z.string()),
      mustExclude: z.array(z.string()),
    }),
  ),
  predictions: z.array(
    z.object({
      id: z.string(),
      beat: z.enum(["understand", "verify"]),
      prompt: z.string(),
      candidates: z
        .array(
          z.object({
            outcome: z.string(),
            correct: z.boolean(),
            why: z.string(),
          }),
        )
        .min(2)
        .max(4),
    }),
  ),
  apply: z.object({
    start: z.string(),
    allowedEdits: z.array(z.enum(["volatile", "synchronized", "atomic", "reorder"])),
    accept: z.object({
      mustExclude: z.array(z.string()),
      mustContain: z.array(z.string()).default([]),
    }),
    minimalFixes: z.array(
      z.object({
        id: z.string(),
        description: z.string(),
        programs: z.string(),
      }),
    ),
    hints: z.array(z.object({ trigger: z.string(), text: z.string() })),
  }),
  verify: z.object({
    breakIt: z.object({
      start: z.string(),
      target: z.string(),
      explanation: z.string(),
    }),
    explorePrompts: z.array(z.string()),
  }),
  modelCovers: z.string().min(1),
  modelDoesNot: z.string().min(1),
});

export type SceneMeta = z.infer<typeof SceneSchema>;
