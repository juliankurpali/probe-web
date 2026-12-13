import { buildHappensBefore, programOrderPredecessors, type HappensBefore } from "./happensBefore.ts";
import type { Action, Program, Witness } from "./types.ts";
import { isInitWrite } from "./types.ts";

export type LaneStatus = "idle" | "running" | "done" | "waiting";

export interface Snapshot {
  step: number;
  memory: Record<string, number>;
  lanes: Record<string, LaneStatus>;
  observed: Record<string, number>;
}

export interface Trace {
  order: string[];
  snapshots: Snapshot[];
}

export function buildTrace(program: Program, witness: Witness): Trace {
  const casWrites = new Set(
    Object.entries(witness.values)
      .filter(([id]) => program.actions.some((a) => a.id === id && a.kind === "cas"))
      .map(([id]) => id)
      .filter((id) => {
        const a = program.actions.find((x) => x.id === id);
        return a?.kind === "cas" && (a.variant === "fetchAdd" || witness.values[id] === 1);
      }),
  );
  const rel = buildHappensBefore(program, witness.syncOrder, casWrites);
  const order = linearExtensionOfHb(program, rel);
  const snapshots: Snapshot[] = [initialSnapshot(program)];
  const memory = { ...snapshots[0]?.memory };
  const seen = new Set<string>();
  const observed: Record<string, number> = {};
  let step = 0;
  const byId = new Map(program.actions.map((a) => [a.id, a]));
  for (const id of order) {
    step += 1;
    seen.add(id);
    const action = byId.get(id);
    if (action) applyAction(action, witness, memory, observed);
    snapshots.push({
      step,
      memory: { ...memory },
      lanes: laneStatus(program, seen, id),
      observed: { ...observed },
    });
  }
  return { order, snapshots };
}

function initialSnapshot(program: Program): Snapshot {
  const lanes: Record<string, LaneStatus> = {};
  for (const t of program.threads) lanes[t] = "idle";
  return { step: 0, memory: { ...program.init }, lanes, observed: {} };
}

function applyAction(
  action: Action,
  witness: Witness,
  memory: Record<string, number>,
  observed: Record<string, number>,
): void {
  if (action.kind === "write") {
    const v = witness.values[action.id];
    if (v !== undefined) memory[action.target] = v;
  }
  if (action.kind === "cas") {
    if (action.variant === "fetchAdd") {
      const v = witness.values[action.id];
      if (v !== undefined) memory[action.target] = v;
    } else if (witness.values[action.id] === 1) {
      memory[action.target] = action.update;
    }
    const seen = witness.values[action.id];
    if (seen !== undefined) observed[action.id] = seen;
  }
  if (action.kind === "read") {
    const w = witness.rf[action.id];
    const v =
      w !== undefined && isInitWrite(w)
        ? (witness.values[w] ?? programInitFromRf(w, witness))
        : w
          ? witness.values[w]
          : undefined;
    const displayed = v ?? witness.values[action.id];
    if (displayed !== undefined) observed[action.id] = displayed;
  }
}

function programInitFromRf(writeId: string, witness: Witness): number | undefined {
  return witness.values[writeId];
}

function laneStatus(program: Program, seen: Set<string>, current: string): Record<string, LaneStatus> {
  const lanes: Record<string, LaneStatus> = {};
  for (const thread of program.threads) {
    const acts = program.actions.filter((a) => a.thread === thread);
    const last = acts[acts.length - 1];
    if (acts.length === 0 || acts.every((a) => !seen.has(a.id))) {
      lanes[thread] = "idle";
    } else if (last && seen.has(last.id)) {
      lanes[thread] = "done";
    } else if (acts.some((a) => a.id === current)) {
      lanes[thread] = "running";
    } else {
      lanes[thread] = "waiting";
    }
  }
  return lanes;
}

function linearExtensionOfHb(program: Program, rel: HappensBefore): string[] {
  const pred = programOrderPredecessors(program);
  for (const [from, tos] of rel.after) {
    for (const to of tos) {
      pred.get(to)?.add(from);
    }
  }
  const remaining = new Set(program.actions.map((a) => a.id));
  const order: string[] = [];
  const stable = program.actions.map((a) => a.id);
  while (remaining.size > 0) {
    const next = stable.find((id) => {
      if (!remaining.has(id)) return false;
      const ps = pred.get(id);
      if (!ps) return true;
      for (const p of ps) {
        if (remaining.has(p)) return false;
      }
      return true;
    });
    if (next === undefined) {
      const fallback = [...remaining][0];
      if (fallback === undefined) break;
      remaining.delete(fallback);
      order.push(fallback);
      continue;
    }
    remaining.delete(next);
    order.push(next);
  }
  return order;
}

