import { enumerateOutcomes } from "./enumerate.ts";
import { buildTrace } from "./trace.ts";
import type { Program, Witness } from "./types.ts";

export function witnesses(program: Program): Map<string, Witness> {
  return enumerateOutcomes(program).outcomes;
}

export function witnessFor(program: Program, outcome: string): Witness | undefined {
  return witnesses(program).get(outcome);
}

export function anyWitness(program: Program): Witness | undefined {
  const map = witnesses(program);
  return [...map.values()][0];
}

export function traceLength(program: Program, witness: Witness): number {
  return buildTrace(program, witness).snapshots.length - 1;
}
