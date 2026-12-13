import type { Action, Program } from "../model/types.ts";
import type { Snapshot, Trace } from "../model/trace.ts";

export function staleOnSnapshot(program: Program, trace: Trace, snap: Snapshot): string[] {
  if (snap.step <= 0) return [];
  const prev = trace.snapshots[snap.step - 1];
  const id = trace.order[snap.step - 1];
  if (!id || !prev) return [];
  const action = program.actions.find((a) => a.id === id);
  if (!action || action.kind !== "read") return [];
  const seen = snap.observed[action.id];
  const lastWritten = prev.memory[action.target];
  if (seen === undefined || lastWritten === undefined) return [];
  if (seen !== lastWritten) return [action.target];
  return [];
}

export function snapshotDescription(
  program: Program,
  trace: Trace,
  snap: Snapshot,
): string {
  const bits: string[] = [];
  if (snap.step === 0) return "The stage is at step 0. Memory holds the initial values.";
  const id = trace.order[snap.step - 1];
  const action = program.actions.find((a) => a.id === id);
  if (action) bits.push(describeAction(action, snap));
  for (const t of program.threads) {
    const st = snap.lanes[t];
    if (st) bits.push(`Thread ${t} is ${st}.`);
  }
  for (const [k, v] of Object.entries(snap.memory)) bits.push(`Memory ${k} is ${v}.`);
  const stale = staleOnSnapshot(program, trace, snap);
  for (const v of stale) bits.push(`stale read of ${v}.`);
  return bits.join(" ");
}

function describeAction(action: Action, snap: Snapshot): string {
  switch (action.kind) {
    case "read":
      return `Thread ${action.thread} has read ${snap.observed[action.id] ?? "?"} from ${action.target}.`;
    case "write":
      return `Thread ${action.thread} has written ${action.target}.`;
    case "cas":
      return `Thread ${action.thread} has run an atomic update of ${action.target}.`;
    case "lock":
      return `Thread ${action.thread} has locked ${action.monitor}.`;
    case "unlock":
      return `Thread ${action.thread} has unlocked ${action.monitor}.`;
    case "start":
      return `Thread ${action.thread} has started ${action.child}.`;
    case "join":
      return `Thread ${action.thread} has joined ${action.child}.`;
    case "print":
      return `Thread ${action.thread} has printed ${action.label}.`;
  }
}
