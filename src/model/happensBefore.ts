import type { RuleId } from "./rules.ts";
import type { Action, Program } from "./types.ts";
import { initWriteId, isSync } from "./types.ts";

export type Edge = {
  from: string;
  to: string;
  rule: RuleId;
};

export type HappensBefore = {
  ids: string[];
  /** from -> nodes that `from` happens-before (irreflexive). */
  after: Map<string, Set<string>>;
  edges: Edge[];
  hasCycle: boolean;
};

export function byId(program: Program): Map<string, Action> {
  return new Map(program.actions.map((a) => [a.id, a]));
}

export function actionsOf(program: Program, thread: string): Action[] {
  return program.actions.filter((a) => a.thread === thread);
}

export function firstAction(program: Program, thread: string): Action | undefined {
  return actionsOf(program, thread)[0];
}

export function lastAction(program: Program, thread: string): Action | undefined {
  const list = actionsOf(program, thread);
  return list[list.length - 1];
}

export function programOrderEdges(program: Program): Edge[] {
  const edges: Edge[] = [];
  for (const thread of program.threads) {
    const list = actionsOf(program, thread);
    for (let i = 0; i < list.length - 1; i++) {
      const from = list[i];
      const to = list[i + 1];
      if (!from || !to) continue;
      edges.push({ from: from.id, to: to.id, rule: "po" });
    }
  }
  return edges;
}

export function programOrderPredecessors(program: Program): Map<string, Set<string>> {
  const pred = new Map<string, Set<string>>();
  for (const action of program.actions) pred.set(action.id, new Set());
  for (const edge of programOrderEdges(program)) {
    pred.get(edge.to)?.add(edge.from);
  }
  return pred;
}

/** Extra SO constraints: start before the child's sync, join after it. */
export function syncOrderPredecessors(program: Program): Map<string, Set<string>> {
  const pred = new Map<string, Set<string>>();
  for (const action of program.actions) {
    if (isSync(action)) pred.set(action.id, new Set());
  }
  for (const thread of program.threads) {
    const syncs = actionsOf(program, thread).filter(isSync);
    for (let i = 0; i < syncs.length - 1; i++) {
      const from = syncs[i];
      const to = syncs[i + 1];
      if (!from || !to) continue;
      pred.get(to.id)?.add(from.id);
    }
  }
  for (const action of program.actions) {
    if (action.kind === "start") {
      for (const childAct of actionsOf(program, action.child)) {
        if (!isSync(childAct)) continue;
        pred.get(childAct.id)?.add(action.id);
      }
    }
    if (action.kind === "join") {
      for (const childAct of actionsOf(program, action.child)) {
        if (!isSync(childAct)) continue;
        pred.get(action.id)?.add(childAct.id);
      }
    }
  }
  return pred;
}

export function synchronizesWith(
  program: Program,
  syncOrder: string[],
  casWrites: ReadonlySet<string> = new Set(),
): Edge[] {
  const ids = byId(program);
  const edges: Edge[] = [];

  for (let i = 0; i < syncOrder.length; i++) {
    const laterId = syncOrder[i];
    if (laterId === undefined) continue;
    const later = ids.get(laterId);
    if (!later) continue;
    for (let j = 0; j < i; j++) {
      const earlierId = syncOrder[j];
      if (earlierId === undefined) continue;
      const earlier = ids.get(earlierId);
      if (!earlier) continue;
      const sw = swPair(earlier, later, casWrites);
      if (sw) edges.push({ from: earlier.id, to: later.id, rule: sw });
    }
  }

  for (const action of program.actions) {
    if (action.kind === "start") {
      const first = firstAction(program, action.child);
      if (first) edges.push({ from: action.id, to: first.id, rule: "start" });
    }
    if (action.kind === "join") {
      const last = lastAction(program, action.child);
      if (last) edges.push({ from: last.id, to: action.id, rule: "join" });
    }
  }

  return edges;
}

function swPair(
  earlier: Action,
  later: Action,
  casWrites: ReadonlySet<string>,
): RuleId | undefined {
  if (earlier.kind === "unlock" && later.kind === "lock" && earlier.monitor === later.monitor) {
    return "unlock-lock";
  }
  if (
    isVolatileWrite(earlier, casWrites) &&
    isVolatileRead(later) &&
    targetOf(earlier) === targetOf(later)
  ) {
    return "volatile";
  }
  return undefined;
}

export function isVolatileWrite(
  action: Action,
  casWrites: ReadonlySet<string> = new Set(),
): boolean {
  if (action.kind === "write") return action.access === "volatile";
  if (action.kind === "cas") return casWrites.has(action.id);
  return false;
}

export function isVolatileRead(action: Action): boolean {
  if (action.kind === "read") return action.access === "volatile";
  if (action.kind === "cas") return true;
  return false;
}

export function targetOf(action: Action): string | undefined {
  if (action.kind === "read" || action.kind === "write" || action.kind === "cas") {
    return action.target;
  }
  return undefined;
}

export function transitiveClosure(ids: string[], edges: Edge[]): HappensBefore {
  const index = new Map(ids.map((id, i) => [id, i]));
  const n = ids.length;
  const mat: boolean[][] = Array.from({ length: n }, () => Array.from({ length: n }, () => false));
  for (const edge of edges) {
    const i = index.get(edge.from);
    const j = index.get(edge.to);
    if (i === undefined || j === undefined) continue;
    const row = mat[i];
    if (row) row[j] = true;
  }
  for (let k = 0; k < n; k++) {
    for (let i = 0; i < n; i++) {
      if (!mat[i]?.[k]) continue;
      for (let j = 0; j < n; j++) {
        if (mat[k]?.[j]) {
          const row = mat[i];
          if (row) row[j] = true;
        }
      }
    }
  }
  let hasCycle = false;
  const after = new Map<string, Set<string>>();
  for (let i = 0; i < n; i++) {
    const from = ids[i];
    if (from === undefined) continue;
    const set = new Set<string>();
    if (mat[i]?.[i]) hasCycle = true;
    for (let j = 0; j < n; j++) {
      if (i !== j && mat[i]?.[j]) {
        const to = ids[j];
        if (to !== undefined) set.add(to);
      }
    }
    after.set(from, set);
  }
  return { ids, after, edges, hasCycle };
}

export function hb(from: string, to: string, rel: HappensBefore): boolean {
  return rel.after.get(from)?.has(to) ?? false;
}

export function buildHappensBefore(
  program: Program,
  syncOrder: string[],
  casWrites: ReadonlySet<string> = new Set(),
): HappensBefore {
  const ids = program.actions.map((a) => a.id);
  const edges = [
    ...programOrderEdges(program),
    ...synchronizesWith(program, syncOrder, casWrites),
  ];
  return transitiveClosure(ids, edges);
}

export function usedVariables(program: Program): string[] {
  const vars = new Set(Object.keys(program.init));
  for (const action of program.actions) {
    const t = targetOf(action);
    if (t) vars.add(t);
  }
  return [...vars];
}

export function allInitIds(program: Program): string[] {
  return usedVariables(program).map(initWriteId);
}
