import { enumerateOutcomes, outcomeList } from "../model/enumerate.ts";
import type { Program, Witness } from "../model/types.ts";
import type { SceneDef } from "../content/catalog.ts";

export type ApplyEdits = {
  field: "plain" | "volatile" | "atomic";
  synchronized: boolean;
};

export type CheckResult =
  | { kind: "passed"; fixId: string; minimal: boolean; programId: string }
  | { kind: "passed-overlocked"; tighter: string; why: string; programId: string }
  | {
      kind: "failed";
      counterexample: string;
      reason: string;
      witness: Witness | undefined;
      programId: string;
    };

export function programIdForEdits(scene: SceneDef, edits: ApplyEdits): string {
  if (scene.meta.id === "09-join-read") {
    if (edits.synchronized) return "fixed";
    return "broken";
  }
  if (scene.meta.id === "01-lost-update") {
    if (edits.field === "atomic") return "atomic";
    if (edits.synchronized) return "synced";
    if (edits.field === "volatile") return "volatile";
    return "broken";
  }
  if (edits.field === "volatile") return "volatile";
  if (edits.synchronized) return "synced";
  return "broken";
}

export function checkProgram(program: Program, accept: SceneDef["meta"]["apply"]["accept"]): {
  ok: boolean;
  outcomes: string[];
  bad?: string;
} {
  const outcomes = outcomeList(enumerateOutcomes(program));
  const set = new Set(outcomes);
  for (const need of accept.mustContain) {
    if (!set.has(need)) return { ok: false, outcomes, bad: need };
  }
  for (const forbid of accept.mustExclude) {
    if (set.has(forbid)) return { ok: false, outcomes, bad: forbid };
  }
  return { ok: true, outcomes };
}

export function runChecker(scene: SceneDef, edits: ApplyEdits): CheckResult {
  const programId = programIdForEdits(scene, edits);
  const program = scene.programs[programId];
  if (!program) {
    return {
      kind: "failed",
      counterexample: "",
      reason: `Missing program ${programId}.`,
      witness: undefined,
      programId,
    };
  }
  const accept = scene.meta.apply.accept;
  const result = checkProgram(program, accept);
  if (!result.ok) {
    const enumerated = enumerateOutcomes(program);
    const bad = accept.mustExclude.find((o) => enumerated.outcomes.has(o)) ?? result.bad ?? "";
    const witness = bad ? enumerated.outcomes.get(bad) : undefined;
    return {
      kind: "failed",
      counterexample: bad,
      reason: failReason(scene, programId, bad),
      witness,
      programId,
    };
  }
  if (scene.meta.id === "01-lost-update" && edits.field === "atomic" && edits.synchronized) {
    return {
      kind: "passed-overlocked",
      tighter: "atomic",
      why: "AtomicInteger already makes the increment one step. The extra lock is not required.",
      programId,
    };
  }
  if (scene.meta.id === "02-visibility" && edits.field === "volatile" && edits.synchronized) {
    return {
      kind: "passed-overlocked",
      tighter: "volatile",
      why: "A volatile flag already makes the two reads monotonic. The extra lock is not required.",
      programId,
    };
  }
  const fix = scene.meta.apply.minimalFixes.find((f) => f.programs === programId);
  const minimal = fix?.id === "atomic" || fix?.id === "volatile";
  return {
    kind: "passed",
    fixId: fix?.id ?? programId,
    minimal,
    programId,
  };
}

function failReason(scene: SceneDef, programId: string, bad: string): string {
  if (scene.meta.id === "01-lost-update") {
    if (programId === "volatile") {
      return "Thread A's write is not atomic with its read. Volatile orders the two accesses with other volatile accesses, but another thread can still run between the read and the write. The model still allows count=1.";
    }
    return "Thread A and Thread B can both read 0 and both write 1. Nothing makes the increment a single step.";
  }
  if (scene.meta.id === "09-join-read" && bad === "r1=0") {
    return "Main read before join can still see the initial 0. Join must complete before the read.";
  }
  if (bad === "r1=1,r2=0") {
    return "A later plain read may still see the initial 0 after an earlier read saw 1. Nothing in synchronization order ties those two reads together.";
  }
  return `The model still produces ${bad}.`;
}

export function producesTarget(scene: SceneDef, edits: ApplyEdits, target: string): boolean {
  const programId = programIdForEdits(scene, edits);
  const program = scene.programs[programId];
  if (!program) return false;
  return outcomeList(enumerateOutcomes(program)).includes(target);
}

export function javaPreview(scene: SceneDef, edits: ApplyEdits): string {
  if (scene.meta.id === "01-lost-update") {
    if (edits.field === "atomic") {
      return "AtomicInteger count = new AtomicInteger(0);\n// each thread:\ncount.incrementAndGet();";
    }
    const field = edits.field === "volatile" ? "volatile int count = 0;" : "int count = 0;";
    const body = edits.synchronized ? "synchronized (m) { count++; }" : "count++;";
    return `${field}\n// each thread:\n${body}`;
  }
  if (edits.field === "volatile") return "volatile boolean flag = false;\n// worker: while (!flag) {}\n// main: flag = true;";
  if (edits.synchronized) {
    return "boolean flag = false;\n// worker and main use the same lock around flag accesses";
  }
  if (scene.meta.id === "09-join-read") {
    if (edits.synchronized) {
      return "t.start();\nt.join();\nint r1 = value; // read after join";
    }
    return "t.start();\nint r1 = value; // read before join\nt.join();";
  }
  return "boolean flag = false;\n// worker: while (!flag) {}\n// main: flag = true;";
}
