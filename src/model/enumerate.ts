import { buildHappensBefore, syncOrderPredecessors } from "./happensBefore.ts";
import { linearExtensions, monitorsWellFormed } from "./linearExtensions.ts";
import { candidateWrites, computeValues, printedOutcome, product, resolveCas } from "./rf.ts";
import type { Action, EnumerationResult, Outcome, Program } from "./types.ts";
import { isCountedAction, isSync } from "./types.ts";

export const MAX_CANDIDATES = 50_000;
export const MAX_COUNTED_ACTIONS = 12;
export { linearExtensions } from "./linearExtensions.ts";

export function enumerateOutcomes(
  program: Program,
  options: { maxCandidates?: number } = {},
): EnumerationResult {
  validate(program);
  const maxCandidates = options.maxCandidates ?? MAX_CANDIDATES;
  const outcomes = new Map<Outcome, WitnessLike>();
  let candidates = 0;
  const syncActions = program.actions.filter(isSync);

  for (const syncOrder of linearExtensions(syncActions, syncOrderPredecessors(program))) {
    if (!monitorsWellFormed(program, syncOrder)) continue;
    const casRf = resolveCas(program, syncOrder);
    const casWrites = new Set(
      program.actions
        .filter((a) => a.kind === "cas" && (a.variant === "fetchAdd" || casRf.values[a.id] === 1))
        .map((a) => a.id),
    );
    const rel = buildHappensBefore(program, syncOrder, casWrites);
    if (rel.hasCycle) continue;
    const reads = program.actions.filter((a): a is Extract<Action, { kind: "read" }> => a.kind === "read");
    const choices = reads.map((r) => ({
      read: r,
      options: candidateWrites(program, r, rel, syncOrder, casRf),
    }));
    if (choices.some((c) => c.options.length === 0)) continue;

    for (const rf of product(choices)) {
      candidates += 1;
      if (candidates > maxCandidates) {
        throw new Error("candidate limit exceeded");
      }
      const mergedRf = { ...casRf.rf, ...rf };
      const values = computeValues(program, mergedRf, casRf.values);
      if (!values) continue;
      const outcome = printedOutcome(program, values);
      if (!outcomes.has(outcome)) {
        outcomes.set(outcome, {
          outcome,
          rf: mergedRf,
          syncOrder: [...syncOrder],
          values,
        });
      }
    }
  }
  return { outcomes, candidates };
}

type WitnessLike = EnumerationResult["outcomes"] extends Map<Outcome, infer W> ? W : never;

export function outcomeList(result: EnumerationResult): Outcome[] {
  return [...result.outcomes.keys()].sort();
}

export function validate(program: Program): void {
  const counted = program.actions.filter(isCountedAction).length;
  if (counted > MAX_COUNTED_ACTIONS) {
    throw new Error(`program has ${counted} counted actions; max is ${MAX_COUNTED_ACTIONS}`);
  }
  const ids = new Set<string>();
  for (const action of program.actions) {
    if (ids.has(action.id)) throw new Error(`duplicate action id ${action.id}`);
    ids.add(action.id);
    if (!program.threads.includes(action.thread)) {
      throw new Error(`unknown thread ${action.thread}`);
    }
  }
  for (const action of program.actions) {
    if (action.kind === "start" && !program.threads.includes(action.child)) {
      throw new Error(`start of missing thread ${action.child}`);
    }
    if (action.kind === "join") {
      const started = program.actions.some((a) => a.kind === "start" && a.child === action.child);
      if (!started) throw new Error(`join without start: ${action.child}`);
    }
  }
}
