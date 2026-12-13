import type { Action, Program } from "./types.ts";

/** Backtracking linear extensions of sync actions under program-order predecessors. */
export function* linearExtensions(
  actions: Action[],
  pred: Map<string, Set<string>>,
): Generator<string[]> {
  const ids = actions.map((a) => a.id);
  const idSet = new Set(ids);
  const remainingPred = new Map<string, Set<string>>();
  for (const id of ids) {
    const src = pred.get(id) ?? new Set();
    remainingPred.set(id, new Set([...src].filter((p) => idSet.has(p))));
  }
  const indeg = new Map<string, number>();
  for (const id of ids) indeg.set(id, remainingPred.get(id)?.size ?? 0);
  yield* extend([], new Set(ids), indeg, remainingPred, ids);
}

function* extend(
  prefix: string[],
  remaining: Set<string>,
  indeg: Map<string, number>,
  pred: Map<string, Set<string>>,
  stable: string[],
): Generator<string[]> {
  if (remaining.size === 0) {
    yield [...prefix];
    return;
  }
  for (const id of stable) {
    if (!remaining.has(id) || (indeg.get(id) ?? 0) !== 0) continue;
    remaining.delete(id);
    prefix.push(id);
    const bumped: string[] = [];
    for (const other of remaining) {
      if (pred.get(other)?.has(id)) {
        indeg.set(other, (indeg.get(other) ?? 0) - 1);
        bumped.push(other);
      }
    }
    yield* extend(prefix, remaining, indeg, pred, stable);
    for (const other of bumped) indeg.set(other, (indeg.get(other) ?? 0) + 1);
    prefix.pop();
    remaining.add(id);
  }
}

export function monitorsWellFormed(program: Program, syncOrder: string[]): boolean {
  const ids = new Map(program.actions.map((a) => [a.id, a]));
  const hold = new Map<string, { thread: string; n: number }>();
  for (const id of syncOrder) {
    const action = ids.get(id);
    if (!action) return false;
    if (action.kind === "lock") {
      const cur = hold.get(action.monitor);
      if (cur && cur.thread !== action.thread) return false;
      hold.set(action.monitor, { thread: action.thread, n: (cur?.n ?? 0) + 1 });
    } else if (action.kind === "unlock") {
      const cur = hold.get(action.monitor);
      if (!cur || cur.thread !== action.thread) return false;
      if (cur.n === 1) hold.delete(action.monitor);
      else hold.set(action.monitor, { thread: cur.thread, n: cur.n - 1 });
    }
  }
  return hold.size === 0;
}
